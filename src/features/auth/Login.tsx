import { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { api, Field, ErrorBox, Form } from '../../shared';

export function Login({ done }: { done: () => void }) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <div className="login-story">
        <div className="brand">
          <span className="brand-symbol">h</span> heron<span className="brand-period">.</span>
        </div>
        <div>
          <span className="eyebrow">A CLEARER WAY TO PAY</span>
          <h1>
            From invoice
            <br />
            to peace of mind.
          </h1>
          <p>
            One workspace for your invoices, approvals,
            <br />
            and everything that comes after.
          </p>
          <div className="story-line">
            <ShieldCheck size={20} /> Built for teams. Designed for trust.
          </div>
        </div>
        <small>HERON PAYABLES · FINANCE, IN FLOW</small>
      </div>
      <div className="login-main">
        <Form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api('/auth/login', 'POST', { email, password });
              done();
            } catch (e: any) {
              setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <span className="eyebrow">YOUR FINANCE WORKSPACE</span>
          <h2>Welcome back</h2>
          <p>Sign in to keep things moving.</p>
          <ErrorBox error={error} />
          <Field label="Email address">
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <button className="primary wide" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
            <ArrowRight size={17} />
          </button>
          <small className="login-note">
            <ShieldCheck size={14} /> Your organisation’s data stays private.
          </small>
        </Form>
      </div>
    </main>
  );
}
