import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, UserCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { registerSchema, type RegisterFormData } from '../schemas';
import { authService } from '../services';
import { useAuthStore, useLanguageStore } from '../store';
import { AuthShell } from '../layouts/AuthShell';
import { Button, cn, Input, PasswordInput } from '../ui';
import { GoogleSignInButton } from '../components/Auth';

type Role = RegisterFormData['role'];

/** Một lựa chọn vai trò: radio thật (bàn phím, trình đọc màn hình) hiển thị dạng thẻ. */
function RoleOption({
  value,
  selected,
  title,
  desc,
  icon: Icon,
  inputProps,
}: {
  value: Role;
  selected: boolean;
  title: string;
  desc: string;
  icon: LucideIcon;
  inputProps: React.ComponentProps<'input'>;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-card border p-3.5 transition-colors',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-500',
        selected ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-surface hover:border-brand-300',
      )}
    >
      <input type="radio" value={value} className="sr-only" {...inputProps} />
      <span
        aria-hidden="true"
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-control',
          selected ? 'bg-brand-700 text-white' : 'bg-brand-100 text-brand-700',
        )}
      >
        <Icon className="size-4.5" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-bold text-ink">{title}</span>
        <span className="text-xs text-muted">{desc}</span>
      </span>
    </label>
  );
}

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { setTokens, setUser, isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '', role: 'CANDIDATE' },
  });

  const selectedRole = useWatch({ control, name: 'role' });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const submit = async (data: RegisterFormData) => {
    setIsLoading(true);
    try {
      const auth = await authService.register({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
        role: data.role,
      });
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
      toast.success(t.auth.registerSuccess);
      navigate(auth.user.role === 'RECRUITER' ? '/screenings' : '/my-resume', { replace: true });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || t.auth.registerFailed);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell>
      <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title font-extrabold text-ink">{t.auth.registerTitle}</h1>
          <p className="text-base text-muted">{t.auth.registerLead}</p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold text-ink">{t.auth.roleLabel}</legend>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <RoleOption
              value="CANDIDATE"
              selected={selectedRole === 'CANDIDATE'}
              title={t.auth.candidateRole}
              desc={t.auth.candidateRoleDesc}
              icon={UserCheck}
              inputProps={register('role')}
            />
            <RoleOption
              value="RECRUITER"
              selected={selectedRole === 'RECRUITER'}
              title={t.auth.recruiterRole}
              desc={t.auth.recruiterRoleDesc}
              icon={Briefcase}
              inputProps={register('role')}
            />
          </div>
          {errors.role?.message && <p className="text-xs font-semibold text-danger-600">{errors.role.message}</p>}
        </fieldset>

        <Input
          label={t.auth.fullNameLabel}
          autoComplete="name"
          placeholder={t.auth.fullNamePlaceholder}
          disabled={isLoading}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label={t.auth.emailLabel}
          type="email"
          autoComplete="email"
          placeholder={t.auth.emailPlaceholder}
          disabled={isLoading}
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordInput
            label={t.auth.passwordLabel}
            autoComplete="new-password"
            placeholder={t.auth.passwordRegisterPlaceholder}
            disabled={isLoading}
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordInput
            label={t.auth.confirmPasswordLabel}
            autoComplete="new-password"
            placeholder={t.auth.confirmPasswordPlaceholder}
            disabled={isLoading}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        <Button type="submit" size="lg" fullWidth loading={isLoading} className="mt-1">
          {isLoading ? t.auth.creatingAccount : t.auth.registerBtn}
        </Button>

        {/* N7d: tài khoản Google mới nhận vai trò đang chọn ở trên */}
        <GoogleSignInButton role={selectedRole === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE'} />

        <p className="text-center text-sm text-muted">
          {t.auth.hasAccount}{' '}
          <Link to="/login" className="font-bold text-brand-700 hover:text-brand-900 hover:underline">
            {t.auth.signInLink}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default RegisterPage;
