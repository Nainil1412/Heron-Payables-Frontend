import { useRef, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { api, Field, ErrorBox, Form } from '../../shared';

export function Login({ done }: { done: () => void }) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [emailError, setEmailError] = useState(''),
    [passwordError, setPasswordError] = useState(''),
    [busy, setBusy] = useState(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const clearErrors = () => {
    setError('');
    setEmailError('');
    setPasswordError('');
  };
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
          onValidationError={clearErrors}
          onSubmit={async (e) => {
            e.preventDefault();
            clearErrors();
            setBusy(true);
            try {
              await api('/auth/login', 'POST', { email, password });
              done();
            } catch (e: any) {
              if (e.field === 'email') {
                setEmailError(e.message);
                emailInput.current?.focus();
              } else if (e.field === 'password') {
                setPasswordError(e.message);
                passwordInput.current?.focus();
              } else setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <span className="eyebrow">YOUR FINANCE WORKSPACE</span>
          <h2>Welcome back</h2>
          <p>Sign in to keep things moving.</p>
          <ErrorBox error={error} />
          <Field label="Email address" error={emailError}>
            <input
              ref={emailInput}
              type="email"
              maxLength={190}
              required
              autoComplete="username"
              value={email}
              onChange={(e) => {
                clearErrors();
                setEmail(e.target.value);
              }}
              placeholder="you@company.com"
            />
          </Field>
          <Field label="Password" error={passwordError}>
            <input
              ref={passwordInput}
              type="password"
              maxLength={128}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                clearErrors();
                setPassword(e.target.value);
              }}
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
