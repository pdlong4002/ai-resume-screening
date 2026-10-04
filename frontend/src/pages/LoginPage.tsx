import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BrainCircuit,
  Mail,
  Lock,
  Loader2,
  LogIn,
  UserCheck,
  Briefcase,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { loginSchema, type LoginFormData } from '../schemas';
import { authService } from '../services';
import { useAuthStore, useLanguageStore } from '../store';
import { LanguageSwitcher } from '../common';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setTokens, setUser, isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/my-resume';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    navigate(from, { replace: true });
    return null;
  }

  const handleLoginSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      const auth = await authService.login(data);
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);

      toast.success(`${t.auth.loginSuccess}! ${t.auth.welcomeBack}, ${auth.user.fullName}`);
      navigate(auth.user.role === 'RECRUITER' ? '/screenings' : from, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || t.auth.invalidCredentials;
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (email: string, pass: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', pass, { shouldValidate: true });
    handleLoginSubmit({ email, password: pass });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative overflow-y-auto">
      {/* Fixed Top-Right Language Switcher */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-8 z-50 animate-fade-in-soft">
        <LanguageSwitcher className="shadow-md shadow-emerald-950/5 border-white/80 bg-white/85 backdrop-blur-md" />
      </div>

      {/* Ambient background glow orbs for rich glass refraction */}
      <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-emerald-400/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-teal-300/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-2/3 left-1/4 w-72 h-72 bg-lime-300/20 rounded-full blur-3xl pointer-events-none" />

      {/* Main Glassmorphic Card */}
      <div className="relative max-w-[430px] w-full bg-white/45 backdrop-blur-2xl rounded-[32px] p-7 sm:p-9 shadow-[0_25px_60px_-10px_rgba(20,60,35,0.14),0_1px_1px_rgba(255,255,255,0.9)_inset] border border-white/60 space-y-6 animate-fade-in-soft">
        {/* Subtle highlight glare on top edge */}
        <div className="absolute -top-12 -left-12 w-44 h-44 bg-white/40 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2 relative">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/60 border border-white/70 shadow-2xs text-[11px] font-semibold text-[#184e36] mb-1">
            <Sparkles className="w-3 h-3 text-emerald-600" />
            <span>{t.auth.aiBadge}</span>
          </div>

          <div className="flex justify-center">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#2b774f] to-[#1c5337] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(28,83,55,0.28)] ring-4 ring-white/60">
              <BrainCircuit className="w-6.5 h-6.5" />
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {t.auth.signInTitle}
          </h2>
          <p className="text-xs text-slate-600 max-w-xs mx-auto">
            {t.auth.signInSubtitle}
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit(handleLoginSubmit)} className="space-y-4 relative">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              {t.auth.emailLabel}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <Mail className="w-4 h-4 text-emerald-800/60" />
              </span>
              <input
                type="email"
                placeholder={t.auth.emailPlaceholder}
                {...register('email')}
                disabled={isLoading}
                className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border ${
                  errors.email
                    ? 'border-rose-400/80 bg-rose-50/40 focus:ring-rose-400/20'
                    : 'border-white/80 bg-white/60 hover:bg-white/80 focus:bg-white/95 focus:border-emerald-600 focus:ring-emerald-500/15'
                } text-slate-800 text-sm focus:outline-none focus:ring-4 transition-all duration-200 placeholder:text-slate-400 shadow-[0_2px_6px_rgba(0,0,0,0.02)]`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-500 mt-1 font-medium">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              {t.auth.passwordLabel}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <Lock className="w-4 h-4 text-emerald-800/60" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={t.auth.passwordPlaceholder}
                {...register('password')}
                disabled={isLoading}
                className={`w-full pl-10 pr-10 py-2.5 rounded-2xl border ${
                  errors.password
                    ? 'border-rose-400/80 bg-rose-50/40 focus:ring-rose-400/20'
                    : 'border-white/80 bg-white/60 hover:bg-white/80 focus:bg-white/95 focus:border-emerald-600 focus:ring-emerald-500/15'
                } text-slate-800 text-sm focus:outline-none focus:ring-4 transition-all duration-200 placeholder:text-slate-400 shadow-[0_2px_6px_rgba(0,0,0,0.02)]`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                title={showPassword ? t.auth.hidePassword : t.auth.showPassword}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-rose-500 mt-1 font-medium">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#236e46] via-[#2a7e51] to-[#236e46] hover:from-[#1c5a38] hover:via-[#236e46] hover:to-[#1c5a38] text-white font-semibold rounded-2xl shadow-[0_8px_20px_rgba(35,110,70,0.32)] hover:shadow-[0_12px_24px_rgba(35,110,70,0.42)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.auth.authenticating}</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>{t.auth.signInBtn}</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Login Test Divider */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-emerald-900/10"></div>
          <span className="flex-shrink mx-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider bg-white/60 px-2.5 py-0.5 rounded-full border border-white/80 shadow-2xs">
            {t.auth.quickDemoBadge}
          </span>
          <div className="flex-grow border-t border-emerald-900/10"></div>
        </div>

        {/* Quick Demo Login Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickLogin('candidate@screenly.ai', 'password123')}
            disabled={isLoading}
            className="group flex items-center justify-center gap-2 py-2.5 px-3 bg-white/65 hover:bg-white/95 text-[#184e36] border border-white/80 hover:border-emerald-200/90 rounded-2xl text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_14px_rgba(35,110,70,0.12)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer disabled:opacity-50"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-100/70 group-hover:bg-emerald-200/80 flex items-center justify-center transition-colors">
              <UserCheck className="w-3.5 h-3.5 text-[#184e36]" />
            </div>
            <span>{t.auth.candidateDemoBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin('recruiter@screenly.ai', 'password123')}
            disabled={isLoading}
            className="group flex items-center justify-center gap-2 py-2.5 px-3 bg-white/65 hover:bg-white/95 text-[#184e36] border border-white/80 hover:border-emerald-200/90 rounded-2xl text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_14px_rgba(35,110,70,0.12)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer disabled:opacity-50"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-100/70 group-hover:bg-emerald-200/80 flex items-center justify-center transition-colors">
              <Briefcase className="w-3.5 h-3.5 text-[#184e36]" />
            </div>
            <span>{t.auth.recruiterDemoBtn}</span>
          </button>
        </div>

        {/* Register Link */}
        <div className="text-center text-xs text-slate-600 pt-2 border-t border-emerald-900/10">
          {t.auth.noAccount}{' '}
          <Link
            to="/register"
            className="font-bold text-[#1e5d3c] hover:text-[#143e28] underline underline-offset-4 decoration-emerald-500/30 hover:decoration-emerald-700 transition-colors"
          >
            {t.auth.createAccountLink}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
