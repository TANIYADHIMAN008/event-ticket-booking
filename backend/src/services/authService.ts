import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { Config } from '../config';
import { Db } from '../db';
import { conflict, unauthorized } from '../errors';
import { AuthUser, Clock, PublicUser, Role } from '../types';
import { LoginInput, RegisterInput } from '../validation';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const toPublic = (row: UserRow): PublicUser => ({ id: row.id, name: row.name, email: row.email, role: row.role });

/** Registration, login and JWT handling. */
export class AuthService {
  constructor(
    private readonly db: Db,
    private readonly config: Pick<Config, 'jwtSecret' | 'jwtExpiresIn' | 'adminEmails' | 'bcryptCost'>,
    private readonly clock: Clock,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const exists = this.db.prepare('SELECT 1 FROM users WHERE email = ?').get(input.email);
    if (exists) throw conflict('An account with this email already exists');

    const role: Role = this.config.adminEmails.includes(input.email) ? 'admin' : 'user';
    const hash = await bcrypt.hash(input.password, this.config.bcryptCost);
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(input.name, input.email, hash, role, this.clock().toISOString());

    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(lastInsertRowid) as UserRow;
    return { user: toPublic(row), token: this.sign(row) };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(input.email) as UserRow | undefined;
    // Same message for unknown email and wrong password so accounts cannot be enumerated.
    const ok = row ? await bcrypt.compare(input.password, row.password_hash) : false;
    if (!row || !ok) throw unauthorized('Invalid email or password');
    return { user: toPublic(row), token: this.sign(row) };
  }

  /** Validates a bearer token and returns the identity it carries. */
  verifyToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.config.jwtSecret) as jwt.JwtPayload;
      return { id: Number(payload.sub), email: String(payload.email), role: payload.role as Role };
    } catch {
      throw unauthorized('Invalid or expired token');
    }
  }

  private sign(row: UserRow): string {
    return jwt.sign({ email: row.email, role: row.role }, this.config.jwtSecret, {
      subject: String(row.id),
      expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'],
    });
  }
}
