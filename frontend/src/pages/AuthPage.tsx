import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { useAuth } from '../auth';

/** Login and registration share one form so validation and error handling live in one place. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto mt-10 grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-violet-stub p-10 text-white md:flex">
        <p className="font-display text-4xl font-extrabold leading-tight">Your seat is waiting.</p>
        <p className="text-white/80">Concerts, conferences, matches and plays. Pick a date, pick your seats, done.</p>
      </div>
      <form onSubmit={submit} className="p-8 sm:p-10">
        <h1 className="font-display text-3xl font-extrabold">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <div className="mt-6 space-y-4">
          {isRegister && (
            <div><label className="label" htmlFor="name">Full name</label><input id="name" className="field" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          )}
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="field" required minLength={isRegister ? 8 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {isRegister && <p className="mt-1 text-xs text-ink-faint">At least 8 characters.</p>}
          </div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">{error}</p>}
        <button className="btn-primary mt-6 w-full" disabled={busy}>{busy ? 'One moment…' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="mt-5 text-center text-sm text-ink-soft">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <Link className="font-bold text-violet-stub underline" to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
