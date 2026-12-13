import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:text-white'}`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <NavLink to="/" className="font-display text-2xl font-extrabold tracking-tight text-white">
          Stubly<span className="text-glow">.</span>
        </NavLink>
        <nav className="flex flex-1 flex-wrap items-center gap-1" aria-label="Main">
          {user && (
            <>
              <NavLink to="/" end className={link}>Events</NavLink>
              <NavLink to="/bookings" className={link}>My bookings</NavLink>
              {user.role === 'admin' && <NavLink to="/admin" className={link}>Manage events</NavLink>}
            </>
          )}
        </nav>
        {user ? (
          <div className="flex items-center gap-3 text-sm text-white/80">
            <span className="hidden sm:inline">{user.name}{user.role === 'admin' && <span className="ml-2 rounded bg-glow px-1.5 py-0.5 text-xs font-bold text-ink">admin</span>}</span>
            <button className="rounded-lg border border-white/25 px-3 py-1.5 font-medium hover:bg-white/10" onClick={() => { logout(); navigate('/login'); }}>
              Log out
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <NavLink to="/login" className={link}>Log in</NavLink>
            <NavLink to="/register" className="rounded-lg bg-glow px-3 py-1.5 text-sm font-bold text-ink">Sign up</NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
