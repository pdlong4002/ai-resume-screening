import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services';
import { useLanguageStore } from '../store';
import { AuthShell } from '../layouts/AuthShell';
import { Button, Input, PasswordInput } from '../ui';

const apiMessage = (err: unknown) => (err as { response?: { data?: { message?: string } } }).response?.data?.message;

/** N7b (G87): xin link đặt lại mật khẩu. Luôn báo cùng một câu, không cho biết email có tài khoản hay không. */
export const ForgotPasswordPage: React.FC = () => {
  const tr = useLanguageStore().t.passwordReset;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err: unknown) {
      setError(apiMessage(err) || tr.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title font-extrabold text-ink">{tr.forgotTitle}</h1>
          <p className="text-base text-muted">{tr.forgotLead}</p>
        </div>
        {sent ? (
          <p role="status" className="rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink">
            {tr.sent}
          </p>
        ) : (
          <>
            <Input
              label={tr.email}
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              disabled={busy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 text-base"
            />
            <Button type="submit" size="lg" fullWidth loading={busy}>
              {tr.sendLink}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
        <p className="text-center text-sm text-muted">
          <Link to="/login" className="font-bold text-brand-700 hover:text-brand-900 hover:underline">
            {tr.backToLogin}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

/** N7b (G87): đặt mật khẩu mới từ link trong email (?token=…). */
export const ResetPasswordPage: React.FC = () => {
  const tr = useLanguageStore().t.passwordReset;
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mismatch = confirm !== '' && confirm !== password;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mismatch) return;
    setBusy(true);
    setError(null);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (err: unknown) {
      setError(apiMessage(err) || tr.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title font-extrabold text-ink">{tr.resetTitle}</h1>
          <p className="text-base text-muted">{tr.resetLead}</p>
        </div>
        {!token ? (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {tr.missingToken}
          </p>
        ) : done ? (
          <p role="status" className="rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink">
            {tr.done}
          </p>
        ) : (
          <>
            <PasswordInput
              label={tr.newPassword}
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={50}
              hint={tr.passwordHint}
              disabled={busy}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 text-base"
            />
            <PasswordInput
              label={tr.confirmPassword}
              autoComplete="new-password"
              required
              disabled={busy}
              error={mismatch ? tr.mismatch : undefined}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="h-11 text-base"
            />
            <Button type="submit" size="lg" fullWidth loading={busy} disabled={mismatch}>
              {tr.save}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
        <p className="text-center text-sm text-muted">
          <Link to={done ? '/login' : '/forgot-password'} className="font-bold text-brand-700 hover:text-brand-900 hover:underline">
            {done ? tr.backToLogin : tr.requestAgain}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
