import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '../../services';
import type { Role } from '../../types';
import { useAuthStore, useLanguageStore } from '../../store';

/** Phần nhỏ của Google Identity Services mà nút này dùng. */
type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential?: string }) => void }) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiLoading: Promise<void> | null = null;

function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoading = null;
      reject(new Error('gsi'));
    };
    document.head.appendChild(script);
  });
  return gsiLoading;
}

/**
 * N7d (G89): nút "Tiếp tục với Google". Ẩn khi máy chủ chưa cấu hình GOOGLE_CLIENT_ID.
 * role chỉ dùng khi tạo tài khoản mới (trang Đăng ký).
 */
export const GoogleSignInButton: React.FC<{ role?: Extract<Role, 'CANDIDATE' | 'RECRUITER'> }> = ({ role }) => {
  const { t, lang } = useLanguageStore();
  const { setTokens, setUser } = useAuthStore();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const roleRef = useRef(role);
  const [failed, setFailed] = useState(false);
  const options = useQuery({ queryKey: ['auth', 'options'], queryFn: () => authService.getOptions(), staleTime: 5 * 60_000 });
  const clientId = options.data?.googleClientId;

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        const gid = window.google?.accounts.id;
        if (cancelled || !gid || !ref.current) return;
        gid.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            if (!credential) return;
            try {
              const auth = await authService.loginWithGoogle(credential, roleRef.current);
              setTokens(auth.accessToken, auth.refreshToken);
              setUser(auth.user);
              toast.success(`${t.auth.loginSuccess}! ${t.auth.welcomeBack}, ${auth.user.fullName}`);
              navigate(auth.user.role === 'RECRUITER' ? '/screenings' : '/my-resume', { replace: true });
            } catch (err: unknown) {
              const e = err as { response?: { data?: { message?: string } } };
              toast.error(e.response?.data?.message || t.googleAuth.failed);
            }
          },
        });
        gid.renderButton(ref.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 320, locale: lang });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [clientId, lang, navigate, setTokens, setUser, t]);

  if (!clientId) return null;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center gap-3 text-xs font-semibold text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        {t.googleAuth.or}
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={ref} />
      {failed && (
        <p role="alert" className="text-sm text-danger-600">
          {t.googleAuth.loadFailed}
        </p>
      )}
    </div>
  );
};

export default GoogleSignInButton;
