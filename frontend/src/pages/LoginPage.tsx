import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { loginSchema, type LoginFormData } from '../schemas';
import { authService } from '../services';
import { useAuthStore, useLanguageStore } from '../store';
import { AuthShell } from '../layouts/AuthShell';
import { Button, Input, PasswordInput } from '../ui';
import { GoogleSignInButton } from '../components/Auth';

/** Đăng nhập nhanh bằng tài khoản demo: chỉ có ở `npm run dev`, không lộ ra bản build thật (U4). */
const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { email: 'candidate@screenly.ai', password: 'password123', role: 'candidate' as const },
      { email: 'recruiter@screenly.ai', password: 'password123', role: 'recruiter' as const },
    ]
  : [];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setTokens, setUser, isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();
  const [isLoading, setIsLoading] = useState(false);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/my-resume';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const submit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      const auth = await authService.login(data);
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
      toast.success(`${t.auth.loginSuccess}! ${t.auth.welcomeBack}, ${auth.user.fullName}`);
      navigate(auth.user.role === 'RECRUITER' ? '/screenings' : from, { replace: true });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || t.auth.invalidCredentials);
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    void submit({ email, password });
  };

  return (
    <AuthShell>
      <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title font-extrabold text-ink">{t.auth.signInHeading}</h1>
          <p className="text-base text-muted">{t.auth.signInLead}</p>
        </div>

        <Input
          label={t.auth.emailLabel}
          type="email"
          autoComplete="email"
          placeholder={t.auth.emailPlaceholder}
          disabled={isLoading}
          error={errors.email?.message}
          className="h-11 text-base"
          {...register('email')}
        />

        <PasswordInput
          label={t.auth.passwordLabel}
          autoComplete="current-password"
          placeholder={t.auth.passwordPlaceholder}
          disabled={isLoading}
          error={errors.password?.message}
          className="h-11 text-base"
          {...register('password')}
        />
        <Link to="/forgot-password" className="-mt-3 self-end text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline">
          {t.passwordReset.forgotLink}
        </Link>

        <Button type="submit" size="lg" fullWidth loading={isLoading} className="mt-1">
          {isLoading ? t.auth.authenticating : t.auth.signInBtn}
        </Button>

        <GoogleSignInButton />

        <p className="text-center text-sm text-muted">
          {t.auth.noAccount}{' '}
          <Link to="/register" className="font-bold text-brand-700 hover:text-brand-900 hover:underline">
            {t.auth.createAccountLink}
          </Link>
        </p>

        {DEMO_ACCOUNTS.length > 0 && (
          <div className="flex flex-col gap-2.5 rounded-card border border-dashed border-line-strong bg-surface-muted p-3.5">
            <span className="text-xs font-bold text-muted">{t.auth.devQuickLogin}</span>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <Button
                  key={a.email}
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => quickLogin(a.email, a.password)}
                >
                  {a.role === 'candidate' ? t.auth.candidateDemoBtn : t.auth.recruiterDemoBtn}
                </Button>
              ))}
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
};

export default LoginPage;
