import type { LucideIcon } from 'lucide-react';
import { Briefcase, Compass, FileText, LineChart, Layers, Sparkles, Users } from 'lucide-react';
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
 * "So khớp mới" còn giữ tới U6f, khi luồng này được gộp vào nút trên CV và trên việc làm.
 */
export const candidateNav: NavSection = {
  title: (t) => t.nav.candidateRole,
  items: [
    { to: '/my-resume', label: (t) => t.nav.myResumes, icon: FileText },
    { to: '/explore-jobs', label: (t) => t.nav.jobs, icon: Briefcase },
    { to: '/history', label: (t) => t.nav.matchResults, icon: LineChart },
    { to: '/new-match', label: (t) => t.nav.newMatch, icon: Sparkles },
  ],
};

/** Recruiter giữ "Khám phá việc làm" (yêu cầu 2026-11-18). */
export const recruiterNav: NavSection = {
  title: (t) => t.nav.recruiterRole,
  items: [
    { to: '/jobs', label: (t) => t.nav.jobPostings, icon: Briefcase },
    { to: '/screenings', label: (t) => t.nav.screenings, icon: Layers },
    { to: '/talent-pool', label: (t) => t.nav.talentPool, icon: Users },
    { to: '/explore-jobs', label: (t) => t.nav.exploreJobs, icon: Compass },
  ],
};
