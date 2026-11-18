import React from 'react';
import { Check, CheckSquare } from 'lucide-react';
import { useLanguageStore } from '../store';
import { LanguageToggle } from './LanguageToggle';

/**
 * Khung trang đăng nhập / đăng ký (U4): chia đôi màn hình. Bên trái giới thiệu 3 điểm mạnh thật của Screenly
 * (ẩn trên màn hình hẹp), bên phải là form rộng rãi. Không còn thẻ kính và đốm màu mờ.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguageStore();
  const points = [
    { title: t.auth.brandScoreTitle, desc: t.auth.brandScoreDesc },
    { title: t.auth.brandEvidenceTitle, desc: t.auth.brandEvidenceDesc },
    { title: t.auth.brandBlindTitle, desc: t.auth.brandBlindDesc },
  ];

  return (
    <div className="flex min-h-screen w-full overflow-y-auto bg-surface">
      <section className="hidden w-[46%] shrink-0 flex-col justify-between gap-12 bg-brand-900 px-12 py-12 text-white lg:flex xl:px-16">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-control bg-white text-brand-700">
            <CheckSquare className="size-4.5" aria-hidden="true" />
          </span>
          <span className="text-xl font-extrabold tracking-tight">screenly</span>
        </div>

        <div className="flex max-w-lg flex-col gap-7">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">{t.auth.brandHeadline}</h2>
          <p className="text-base leading-relaxed text-brand-200">{t.auth.brandSubline}</p>
          <ul className="flex flex-col gap-4">
            {points.map((p) => (
              <li key={p.title} className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-control bg-brand-700" aria-hidden="true">
                  <Check className="size-4 text-brand-200" strokeWidth={2.6} />
                </span>
                <span className="text-base leading-normal text-brand-100">
                  <strong className="font-bold text-white">{p.title}</strong>
                  {' · '}
                  {p.desc}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-brand-300">© Screenly</p>
      </section>

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-16 sm:px-8">
        <div className="absolute right-4 top-4 sm:right-8 sm:top-6">
          <LanguageToggle />
        </div>
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <span className="flex size-9 items-center justify-center rounded-control bg-brand-700 text-white">
            <CheckSquare className="size-4.5" aria-hidden="true" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-ink">screenly</span>
        </div>
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}

export default AuthShell;
