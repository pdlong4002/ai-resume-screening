import React, { Suspense } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  History,
  LogOut,
  BrainCircuit,
  User as UserIcon,
  Briefcase,
  Database,
  Layers,
  Compass,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, useLanguageStore } from '../store';
import { authService } from '../services';
import { TOAST_MESSAGES } from '../constants';
import { LanguageSwitcher, PageFallback } from '../common';

export const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { t } = useLanguageStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network error on logout
    }
    logout();
    toast.info(TOAST_MESSAGES.LOGOUT_SUCCESS);
    navigate('/login');
  };

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] transition-all duration-200 ease-out cursor-pointer outline-none focus:outline-none focus-visible:outline-none border-0 ring-0 focus:ring-0 select-none ${isActive
      ? 'bg-[#c8eac2] text-[#174726] font-bold shadow-[0_3px_10px_rgba(25,70,38,0.08)]'
      : 'text-[#487353] hover:text-[#174726] hover:bg-[#c8eac2]/45 font-semibold'
    }`;

  const isRecruiterOrAdmin = user?.role === 'RECRUITER' || user?.role === 'ADMIN';

  return (
    <div className="h-screen w-full p-3 sm:p-4 md:p-5 flex items-stretch overflow-hidden box-border">
      {/* ===== ONE SHELL wrapping sidebar + main (matching green.png) ===== */}
      <div className="flex-1 flex gap-2 md:gap-2.5 p-2.5 sm:p-3 rounded-[28px] md:rounded-[32px] bg-white/35 backdrop-blur-2xl border border-white/50 shadow-[0_30px_80px_rgba(40,100,60,0.12)] overflow-hidden">

        {/* ---- LEFT SIDEBAR ---- */}
        <aside className="w-52 md:w-56 shrink-0 flex flex-col justify-between p-2 select-none min-h-0">
          <div>
            {/* Brand Logo */}
            <div className="flex items-center gap-3 px-2 py-1.5 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-[#1d522e] flex items-center justify-center text-white shadow-sm shrink-0">
                <BrainCircuit className="w-5.5 h-5.5" />
              </div>
              <div className="flex items-baseline">
                <span className="font-extrabold text-[19px] tracking-tight text-[#153e24]">
                  screenly
                </span>
                <span className="font-black text-2xl text-[#1d522e] leading-none">.</span>
              </div>
            </div>

            {/* Navigation Menu */}
            <nav className="space-y-1.5">
              {/* Candidate Navigation (Hidden for Recruiter) */}
              {!isRecruiterOrAdmin && (
                <>
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#517a5c]">
                    {t.nav.myPanel}
                  </div>

                  <NavLink to="/my-resume" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <FileText className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.myResumes}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/explore-jobs" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Compass className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.exploreJobs}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/new-match" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Sparkles className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.newMatch}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/history" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <History className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.matchHistory}</span>
                      </>
                    )}
                  </NavLink>
                </>
              )}

              {/* Recruiter Navigation */}
              {isRecruiterOrAdmin && (
                <>
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#517a5c]">
                    {t.nav.recruiter}
                  </div>

                  <NavLink to="/screenings" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Layers className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.batchScreenings}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/talent-pool" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Database className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.talentPool}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/jobs" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Briefcase className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.jobOpenings}</span>
                      </>
                    )}
                  </NavLink>

                  <NavLink to="/explore-jobs" className={navItemClass}>
                    {({ isActive }) => (
                      <>
                        <Compass className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                        <span>{t.nav.exploreJobs}</span>
                      </>
                    )}
                  </NavLink>
                </>
              )}

              {/* Divider separating main workspace from settings & support (matching green.png reference) */}
              <div className="pt-3.5 mt-3 border-t border-[#174726]/15 space-y-1">
                <NavLink to="/settings" className={navItemClass}>
                  {({ isActive }) => (
                    <>
                      <Settings className={`w-4.5 h-4.5 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#174726]' : 'text-[#487353] group-hover:text-[#174726]'}`} />
                      <span>{t.nav.settings}</span>
                    </>
                  )}
                </NavLink>

                <a
                  href="mailto:support@screenly.ai"
                  className={navItemClass({ isActive: false })}
                  title={t.nav.helpCenter || 'Trợ giúp'}
                >
                  <HelpCircle className="w-4.5 h-4.5 shrink-0 text-[#487353] group-hover:text-[#174726] transition-colors duration-200" />
                  <span>{t.nav.helpCenter || 'Trợ giúp'}</span>
                </a>
              </div>
            </nav>
          </div>

          {/* User Profile Card and Language Switcher at bottom */}
          <div className="space-y-2">
            <LanguageSwitcher className="w-full justify-between" />

            <div
              onClick={() => navigate('/settings')}
              title={user?.fullName || 'Settings'}
              className="flex items-center justify-between p-2.5 rounded-2xl bg-white border border-[#cbe8ca] shadow-[0_2px_12px_rgba(30,70,40,0.06)] transition-all duration-300 hover:shadow-[0_4px_16px_rgba(30,70,40,0.1)] hover:border-[#1d522e]/40 cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#1d522e] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : <UserIcon className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate leading-snug group-hover:text-[#174726] transition-colors">
                    {user?.fullName || 'Demo User'}
                  </p>
                  <p className="text-[10px] text-[#517a5c] font-semibold truncate capitalize leading-snug">
                    {user?.role?.toLowerCase() === 'recruiter' ? t.nav.recruiterRole : (user?.role?.toLowerCase() || t.nav.candidateRole)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleLogout();
                }}
                title={t.nav.logout}
                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors duration-200 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* ---- RIGHT MAIN CONTENT (white panel inside the shell) ---- */}
        <main className="flex-1 bg-white rounded-[22px] md:rounded-[26px] shadow-[0_10px_40px_rgba(40,100,60,0.08)] flex flex-col overflow-hidden min-h-0">
          <div className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-9">
            <div key={location.pathname} className="animate-fade-in-soft">
              {/* Suspense riêng để sidebar/topbar không biến mất khi page đang tải (P6) */}
              <Suspense fallback={<PageFallback />}>
                <Outlet />
              </Suspense>
            </div>
          </div>
        </main>

      </div>
    </div>
  );
};

export default MainLayout;
