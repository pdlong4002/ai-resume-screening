import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Search,
  Sparkles,
  RefreshCw,
  Clock,
  GraduationCap,
  CheckCircle2,
  Send,
  Eye,
  SlidersHorizontal,
  Check,
  Calendar,
  UserCheck,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { jdService } from '../services';
import type { JdResponse, JobApplicationResponse } from '../types';
import { EmptyState, Skeleton } from '../common';
import {
  JobDescriptionModal,
  ApplyJobModal,
  JdApplicantsModal,
} from '../components/JD';
import { useAuthStore, useLanguageStore } from '../store';

const POPULAR_SKILL_TAGS = [
  'Java',
  'Spring Boot',
  'React',
  'TypeScript',
  'Python',
  'Docker',
  'Redis',
  'MySQL',
  'AWS',
  'Node.js',
];

export const ExploreJobsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t, lang } = useLanguageStore();

  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';

  const [jobs, setJobs] = useState<JdResponse[]>([]);
  const [myApplications, setMyApplications] = useState<JobApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [expFilter, setExpFilter] = useState<'ALL' | 'FRESHER' | 'MID' | 'SENIOR'>('ALL');
  const [activeTab, setActiveTab] = useState<'ALL' | 'APPLIED'>('ALL');

  // Modals state
  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [applyJd, setApplyJd] = useState<JdResponse | null>(null);
  const [applicantsJd, setApplicantsJd] = useState<JdResponse | null>(null);

  // Application withdrawal state
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<number | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState<number | null>(null);

  const handleWithdrawApplication = async (jdId: number) => {
    const app = myApplications.find((a) => a.jdId === jdId);
    if (!app) return;

    setIsWithdrawing(jdId);
    try {
      await jdService.deleteJobApplication(app.id);
      setMyApplications((prev) => prev.filter((a) => a.id !== app.id));
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jdId
            ? {
                ...j,
                hasApplied: false,
                applicationsCount: Math.max(0, (j.applicationsCount || 1) - 1),
              }
            : j
        )
      );
      setConfirmWithdrawId(null);
      toast.success(
        lang === 'vi'
          ? 'Đã hủy hồ sơ ứng tuyển khỏi vị trí này!'
          : 'Application withdrawn successfully!'
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể hủy hồ sơ ứng tuyển');
    } finally {
      setIsWithdrawing(null);
    }
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsData, appsData] = await Promise.all([
        jdService.getExploreJobs(),
        !isRecruiter ? jdService.getMyApplications().catch(() => []) : Promise.resolve([]),
      ]);
      setJobs(jobsData || []);
      setMyApplications(appsData || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load jobs';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [isRecruiter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const appliedJdIds = useMemo(() => {
    return new Set(myApplications.map((a) => a.jdId));
  }, [myApplications]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((jd) => {
      // Tab filter
      if (activeTab === 'APPLIED') {
        if (!appliedJdIds.has(jd.id) && !jd.hasApplied) return false;
      }

      // Keyword search
      const matchesSearch =
        searchQuery.trim() === '' ||
        jd.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        jd.rawText.toLowerCase().includes(searchQuery.toLowerCase().trim());

      // Skill tag filter
      const parsed = jd.parsedData;
      const skills = [
        ...(parsed?.requiredSkills || jd.requiredSkills?.map((s) => s.canonicalName) || []),
        ...(parsed?.preferredSkills || jd.preferredSkills?.map((s) => s.canonicalName) || []),
      ].map((s) => s.toLowerCase());

      const matchesSkill =
        !selectedSkill || skills.includes(selectedSkill.toLowerCase());

      // Experience filter
      const exp = parsed?.minYears ?? jd.minYears ?? 0;
      let matchesExp = true;
      if (expFilter === 'FRESHER') matchesExp = exp < 1;
      else if (expFilter === 'MID') matchesExp = exp >= 1 && exp < 3;
      else if (expFilter === 'SENIOR') matchesExp = exp >= 3;

      return matchesSearch && matchesSkill && matchesExp;
    });
  }, [jobs, activeTab, appliedJdIds, searchQuery, selectedSkill, expFilter]);

  const formatExperience = (years: number | null | undefined) => {
    if (years == null) return t.common.notSpecified;
    if (years === 0) return t.common.fresher;
    if (lang === 'vi') return `${years} ${t.common.years}`;
    return `${years} ${years === 1 ? 'Year' : 'Years'}`;
  };

  const handleToggleStatus = async (jd: JdResponse) => {
    const nextStatus = jd.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    try {
      await jdService.updateJdStatus(jd.id, nextStatus);
      toast.success(
        lang === 'vi'
          ? `Đã cập nhật trạng thái tuyển dụng thành công!`
          : `Job hiring status updated successfully!`
      );
      setJobs((prev) =>
        prev.map((item) => (item.id === jd.id ? { ...item, status: nextStatus } : item))
      );
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            {t.exploreJobsPage.pageTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.exploreJobsPage.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchJobs}
            disabled={loading}
            title={t.jobsPage.refreshList}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174726] flex items-center justify-center shrink-0 border border-emerald-100/60">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.exploreJobsPage.openPositions}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {jobs.filter((j) => j.status !== 'CLOSED').length}
            </p>
          </div>
        </div>

        {!isRecruiter ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100/60">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {t.exploreJobsPage.appliedCount}
              </p>
              <p className="text-lg font-black text-slate-900 leading-tight">
                {myApplications.length}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100/60">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {lang === 'vi' ? 'Tuyển dụng chủ động' : 'Recruitment Portal'}
              </p>
              <p className="text-lg font-black text-slate-900 leading-tight">
                {jobs.length} JDs
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100/60">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              AI Matching
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              1-Click
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-slate-50 p-4 sm:p-5 rounded-3xl border border-emerald-100/80 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.exploreJobsPage.searchPlaceholder}
              className="w-full pl-9 pr-4 py-2.5 text-xs rounded-2xl border border-emerald-200/80 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] shadow-2xs"
            />
          </div>

          {/* Tab Switcher: All Jobs vs Applied Jobs */}
          {!isRecruiter && (
            <div className="flex items-center gap-1 p-1 bg-white rounded-2xl border border-emerald-100 self-start sm:self-auto text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveTab('ALL')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  activeTab === 'ALL'
                    ? 'bg-[#1d522e] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.exploreJobsPage.allJobs}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('APPLIED')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'APPLIED'
                    ? 'bg-[#1d522e] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{t.exploreJobsPage.myApplications}</span>
                {myApplications.length > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      activeTab === 'APPLIED'
                        ? 'bg-white text-[#174726]'
                        : 'bg-emerald-100 text-[#174726]'
                    }`}
                  >
                    {myApplications.length}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Skill Chips & Experience Level Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3" />
            <span>Skills:</span>
          </span>

          {POPULAR_SKILL_TAGS.map((skill) => {
            const isSelected = selectedSkill?.toLowerCase() === skill.toLowerCase();
            return (
              <button
                key={skill}
                type="button"
                onClick={() => setSelectedSkill(isSelected ? null : skill)}
                className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#1d522e] text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-emerald-50 hover:text-[#174726] border border-slate-200/80'
                }`}
              >
                {skill}
              </button>
            );
          })}

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* Exp Level Filter */}
          <div className="flex items-center gap-1 p-0.5 bg-white rounded-xl border border-slate-200/80">
            {(['ALL', 'FRESHER', 'MID', 'SENIOR'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setExpFilter(filter)}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  expFilter === filter
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {filter === 'ALL'
                  ? t.common.all
                  : filter === 'FRESHER'
                  ? t.talentPoolPage.fresherOnly
                  : filter === 'MID'
                  ? t.talentPoolPage.midLevel
                  : t.talentPoolPage.seniorLevel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3"
            >
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-6 w-16 rounded-lg" />
                <Skeleton className="h-6 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<Briefcase className="w-8 h-8 text-[#174726]" />}
            title={
              activeTab === 'APPLIED'
                ? t.exploreJobsPage.noApplicationsYet
                : t.exploreJobsPage.noJobsFound
            }
            description={
              activeTab === 'APPLIED'
                ? t.exploreJobsPage.noApplicationsYetDesc
                : t.exploreJobsPage.noJobsFoundDesc
            }
            actionText={
              activeTab === 'APPLIED'
                ? t.exploreJobsPage.allJobs
                : undefined
            }
            onAction={
              activeTab === 'APPLIED'
                ? () => setActiveTab('ALL')
                : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((jd) => {
            const parsed = jd.parsedData;
            const required =
              parsed?.requiredSkills || jd.requiredSkills?.map((s) => s.canonicalName) || [];
            const preferred =
              parsed?.preferredSkills || jd.preferredSkills?.map((s) => s.canonicalName) || [];
            const minYears = parsed?.minYears ?? jd.minYears;
            const educationLevel = parsed?.educationLevel ?? jd.educationLevel;
            const isApplied = appliedJdIds.has(jd.id) || jd.hasApplied;
            const isClosed = jd.status === 'CLOSED';

            return (
              <div
                key={jd.id}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#1d522e]/40 hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Bar: Title & Status Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#174726] transition-colors leading-snug line-clamp-2">
                      {jd.title}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isClosed
                            ? 'bg-rose-50 text-rose-700 border border-rose-100'
                            : 'bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center gap-1'
                        }`}
                      >
                        {!isClosed && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        )}
                        <span>
                          {isClosed
                            ? t.exploreJobsPage.closedHiring
                            : t.exploreJobsPage.activeHiring}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Criteria: Exp, Education, Date */}
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                      <Clock className="w-3 h-3 text-[#1d522e]" />
                      <span>{formatExperience(minYears)}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                      <GraduationCap className="w-3 h-3 text-indigo-600" />
                      <span>{educationLevel || t.common.notSpecified}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-1 text-slate-400 text-[10px] ml-auto">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(jd.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>

                  {/* Required Skills */}
                  {required.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t.jobsPage.requiredSkills} ({required.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {required.slice(0, 4).map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                          >
                            {skill}
                          </span>
                        ))}
                        {required.length > 4 && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500">
                            +{required.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Preferred Skills */}
                  {preferred.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t.jobsPage.preferredSkills}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {preferred.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-sky-50 text-sky-800 border border-sky-100 flex items-center gap-1"
                          >
                            <Sparkles className="w-2.5 h-2.5 text-sky-500" />
                            <span>{skill}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewJdId(jd.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t.exploreJobsPage.viewDetails}</span>
                    </button>

                    {/* Quick AI Match (Navigates to /new-match?jdId=...) */}
                    <button
                      type="button"
                      onClick={() => navigate(`/new-match?jdId=${jd.id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t.exploreJobsPage.quickMatch}</span>
                    </button>
                  </div>

                  {/* Recruiter vs Candidate Action */}
                  {isRecruiter ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setApplicantsJd(jd)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 transition-colors cursor-pointer flex-1 justify-center"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>
                          {t.jobsPage.viewApplicants} ({jd.applicationsCount || 0})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(jd)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          isClosed
                            ? 'bg-emerald-100 text-[#174726] hover:bg-emerald-200'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        }`}
                      >
                        {isClosed ? t.exploreJobsPage.activeHiring : t.jobsPage.statusClosed}
                      </button>
                    </div>
                  ) : (
                    <div className="pt-1">
                      {isApplied ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 py-2 rounded-full text-xs font-bold bg-emerald-50 text-[#174726] border border-emerald-200 flex items-center justify-center gap-1.5">
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>{t.exploreJobsPage.applied}</span>
                          </div>

                          {confirmWithdrawId === jd.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-full px-2 py-1 animate-in fade-in">
                              <button
                                type="button"
                                disabled={isWithdrawing === jd.id}
                                onClick={() => handleWithdrawApplication(jd.id)}
                                className="text-[11px] font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
                              >
                                {isWithdrawing === jd.id
                                  ? 'Đang hủy...'
                                  : lang === 'vi'
                                  ? 'Xác nhận hủy'
                                  : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmWithdrawId(null)}
                                className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer ml-0.5"
                                title="Đóng"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmWithdrawId(jd.id)}
                              className="px-3 py-2 rounded-full text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                              title={lang === 'vi' ? 'Hủy / Rút hồ sơ đã nộp vào vị trí này' : 'Withdraw application'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">
                                {lang === 'vi' ? 'Rút hồ sơ' : 'Withdraw'}
                              </span>
                            </button>
                          )}
                        </div>
                      ) : isClosed ? (
                        <button
                          disabled
                          className="w-full py-2 rounded-full text-xs font-bold bg-slate-100 text-slate-400 cursor-not-allowed text-center"
                        >
                          {t.exploreJobsPage.closedHiring}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setApplyJd(jd)}
                          className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-full text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white shadow-sm hover:shadow transition-all cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{t.exploreJobsPage.applyNow}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full JD Detail Modal */}
      <JobDescriptionModal
        isOpen={viewJdId !== null}
        onClose={() => setViewJdId(null)}
        jdId={viewJdId}
      />

      {/* Candidate Apply Modal */}
      <ApplyJobModal
        isOpen={applyJd !== null}
        onClose={() => setApplyJd(null)}
        jd={applyJd}
        onSuccess={() => {
          fetchJobs();
        }}
      />

      {/* Recruiter View Applicants Modal */}
      <JdApplicantsModal
        isOpen={applicantsJd !== null}
        onClose={() => setApplicantsJd(null)}
        jd={applicantsJd}
      />
    </div>
  );
};

export default ExploreJobsPage;
