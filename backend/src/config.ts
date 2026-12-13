export interface Config {
  port: number;
  databaseFile: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  adminEmails: string[];
  corsOrigin: string;
  bcryptCost: number;
}

/** Reads configuration from the environment, with safe defaults for local development. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const jwtSecret = env.JWT_SECRET ?? 'dev-only-secret-change-me';
  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }
  return {
    port: Number(env.PORT ?? 4000),
    databaseFile: env.DATABASE_FILE ?? './data/tickets.db',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '8h',
    adminEmails: (env.ADMIN_EMAILS ?? 'admin@example.com')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    bcryptCost: Number(env.BCRYPT_COST ?? 10),
  };
}
