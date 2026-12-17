'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function OneClickMedLogin() {
  const router = useRouter();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);

  
  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.ok) throw new Error(payload?.error || 'Login failed');
      router.push('/dashboard');
    } catch (e) {
      setError(e.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-root">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="7" fill="var(--color-text-primary)"/>
              <path d="M9 14h10M14 9v10" stroke="var(--color-background-primary)" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <h1 className="login-title">OneClickMed</h1>
          <p className="login-sub">Sign in to your staff account</p>
        </div>

        <form onSubmit={onSubmit} className="login-form">
          <div className="login-field">
            <label className="login-label" htmlFor="ocm-email">Email</label>
            <input
              id="ocm-email"
              className="login-input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="ocm-password">Password</label>
            <input
              id="ocm-password"
              className="login-input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="login-error">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M7 4.5v3M7 9.5v.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}

          <button className="login-btn" type="submit" disabled={busy}>
            {busy
              ? <><span className="login-spinner" aria-hidden="true" />Signing in…</>
              : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}