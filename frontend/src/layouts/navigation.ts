import type { LucideIcon } from 'lucide-react';
import { Briefcase, ClipboardList, Compass, FileText, LayoutDashboard, LineChart, Layers, ShieldCheck, SquareKanban, Users } from 'lucide-react';
import type { Translations } from '../locales/en';

export type NavItem = {
  to: string;
  label: (t: Translations) => string;
  icon: LucideIcon;
};

export type NavSection = {
  title: (t: Translations) => string;
  items: NavItem[];
};

/**
 * Menu theo vai trò (U3, U7). Mọi mục đều có icon; ứng viên và recruiter dùng chung một Sidebar.
 * "So khớp mới" không còn là mục menu (U6f): là nút trên thẻ CV, thẻ việc làm và trang Kết quả match.
 */
export const candidateNav: NavSection = {
  title: (t) => t.nav.candidateRole,
  items: [
    { to: '/dashboard', label: (t) => t.nav.dashboard, icon: LayoutDashboard },
    { to: '/my-resume', label: (t) => t.nav.myResumes, icon: FileText },
    { to: '/explore-jobs', label: (t) => t.nav.jobs, icon: Briefcase },
    { to: '/applications', label: (t) => t.nav.applications, icon: ClipboardList },
    { to: '/history', label: (t) => t.nav.matchResults, icon: LineChart },
  ],
};

/** Recruiter giữ "Khám phá việc làm" (yêu cầu 2026-11-18). */
export const recruiterNav: NavSection = {
  title: (t) => t.nav.recruiterRole,
  items: [
    { to: '/dashboard', label: (t) => t.nav.dashboard, icon: LayoutDashboard },
    { to: '/jobs', label: (t) => t.nav.jobPostings, icon: Briefcase },
    { to: '/pipeline', label: (t) => t.nav.pipeline, icon: SquareKanban },
    { to: '/screenings', label: (t) => t.nav.screenings, icon: Layers },
    { to: '/talent-pool', label: (t) => t.nav.talentPool, icon: Users },
    { to: '/explore-jobs', label: (t) => t.nav.exploreJobs, icon: Compass },
  ],
};

/** N17: nhóm Quản trị, chỉ ADMIN (hiện bên dưới menu recruiter). */
export const adminNav: NavSection = {
  title: (t) => t.nav.adminRole,
  items: [{ to: '/admin', label: (t) => t.nav.admin, icon: ShieldCheck }],
};
