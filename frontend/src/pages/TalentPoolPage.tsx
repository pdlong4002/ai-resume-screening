import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Sparkles,
  RefreshCw,
  Clock,
  GraduationCap,
  Mail,
  Eye,
  X,
  SlidersHorizontal,
  Code2,
  User,
  Check,
  FileCheck2,
  Briefcase,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, screeningService } from '../services';
import type { ResumeResponse, ScreeningResponse } from '../types';
import { Skeleton, EmptyState, LoadMoreButton } from '../common';
import { BulkResumeUploadModal, ParsedResumeModal } from '../components/Resume';
import { ConfirmDialog } from '../ui';
import { useLanguageStore } from '../store';
import { formatYearsExperience } from '../utils';

const POPULAR_SKILLS = [
  'Java',
  'Spring Boot',
  'React',
  'TypeScript',
  'Python',
  'Docker',
  'Redis',
  'SQL',
  'Node.js',
  'AWS',
];

/** Số CV mỗi lần tải (backend giới hạn tối đa 100). */
const TALENT_PAGE_SIZE = 30;

export const TalentPoolPage: React.FC = () => {
  const { t, lang } = useLanguageStore();

  const [candidates, setCandidates] = useState<ResumeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  // N13: tải nhiều CV vào kho
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  // G35: talent pool phân trang ở backend
  const [poolPage, setPoolPage] = useState(1);
  const [poolTotal, setPoolTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  // Search & Filter state
  const [aiQuery, setAiQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [expFilter, setExpFilter] = useState<'ALL' | 'FRESHER' | 'MID' | 'SENIOR'>('ALL');

  // Fullscreen Parsed Resume Modal
  const [selectedResume, setSelectedResume] = useState<ResumeResponse | null>(null);
  const [modalDefaultTab, setModalDefaultTab] = useState<'pdf' | 'profile'>('pdf');

  // Delete candidate state
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  // U6b: xóa từ modal CV thì hỏi xác nhận sau khi modal đã đóng
  const [modalDeleteId, setModalDeleteId] = useState<number | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const handleDeleteCandidate = async (candidateId: number) => {
    setDeletingId(candidateId);
    try {
      await resumeService.deleteResume(candidateId);
      setCandidates((prev) => prev.filter((c) => c.id !== candidateId));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(candidateId);
        return next;
      });
      setConfirmDeleteId(null);
      toast.success(
        lang === 'vi'
          ? 'Đã xóa ứng viên khỏi kho dữ liệu thành công!'
          : 'Candidate removed from talent pool successfully!'
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Không thể xóa ứng viên');
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleting(true);
    try {
      await Promise.all(Array.from(selectedIds).map((id) => resumeService.deleteResume(id)));
      setCandidates((prev) => prev.filter((c) => !selectedIds.has(c.id)));
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      toast.success(
        lang === 'vi'
          ? 'Đã xóa các ứng viên được chọn thành công!'
          : 'Selected candidates deleted successfully!'
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Có lỗi xảy ra khi xóa ứng viên');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const navigate = useNavigate();

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Add to Screening Campaign modal state
  const [isAddToScreeningModalOpen, setIsAddToScreeningModalOpen] = useState(false);
  const [screenings, setScreenings] = useState<ScreeningResponse[]>([]);
  const [selectedScreeningId, setSelectedScreeningId] = useState<number | null>(null);
  const [loadingScreenings, setLoadingScreenings] = useState(false);
  const [isSubmittingImport, setIsSubmittingImport] = useState(false);

  // Toggle selection
  const toggleSelectCandidate = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Open modal and fetch active screenings
  const handleOpenAddToScreeningModal = async () => {
    setIsAddToScreeningModalOpen(true);
    setLoadingScreenings(true);
    try {
      const res = await screeningService.getMyScreenings(1, 100);
      setScreenings(res.items || []);
      if (res.items && res.items.length > 0) {
        setSelectedScreeningId(res.items[0].id);
      }
    } catch {
      toast.error('Failed to load screening campaigns');
    } finally {
      setLoadingScreenings(false);
    }
  };

  // Confirm import into selected screening
  const handleConfirmImport = async () => {
    if (!selectedScreeningId || selectedIds.size === 0) return;
    setIsSubmittingImport(true);
    try {
      const ids = Array.from(selectedIds);
      const res = await screeningService.importResumes(selectedScreeningId, ids);
      toast.success(
        lang === 'vi'
          ? `Đã thêm ${res.acceptedFiles || ids.length} ứng viên vào đợt lọc thành công!`
          : `Successfully added ${res.acceptedFiles || ids.length} candidates to screening!`,
        {
          action: {
            label: lang === 'vi' ? 'Xem đợt lọc' : 'View Screening',
            onClick: () => navigate(`/screenings/${selectedScreeningId}`),
          },
        }
      );
      setSelectedIds(new Set());
      setIsAddToScreeningModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to import candidates to screening';
      toast.error(msg);
    } finally {
      setIsSubmittingImport(false);
    }
  };

  const fetchCandidates = useCallback(async (queryText?: string, skillTag?: string, page = 1) => {
    const append = page > 1;
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const data = await resumeService.getTalentPool({
        query: queryText || undefined,
        skill: skillTag || undefined,
        page,
        size: TALENT_PAGE_SIZE,
      });
      setCandidates((prev) => (append ? [...prev, ...data.items] : data.items));
      setPoolPage(page);
      setPoolTotal(data.totalElements);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load talent pool';
      toast.error(msg);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchCandidates(activeQuery, selectedSkill || undefined);
  }, [fetchCandidates, activeQuery, selectedSkill]);

  const handleAiSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(aiQuery.trim());
  };

  const handleClearSearch = () => {
    setAiQuery('');
    setActiveQuery('');
    setSelectedSkill(null);
    setExpFilter('ALL');
  };

  // Filter in memory by experience level
  const displayedCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const exp = c.parsedData?.totalYearsExperience ?? 0;
      if (expFilter === 'FRESHER') return exp < 1;
      if (expFilter === 'MID') return exp >= 1 && exp < 3;
      if (expFilter === 'SENIOR') return exp >= 3;
      return true;
    });
  }, [candidates, expFilter]);

  // Quick stats
  const stats = useMemo(() => {
    const total = Math.max(poolTotal, candidates.length);
    const exps = candidates
      .map((c) => c.parsedData?.totalYearsExperience)
      .filter((e): e is number => e != null);

    const avg = exps.length > 0 ? Math.round((exps.reduce((a, b) => a + b, 0) / exps.length) * 10) / 10 : 0;
    const seniors = exps.filter((e) => e >= 3).length;

    return { total, avg, seniors };
  }, [candidates, poolTotal]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            {t.talentPoolPage.pageTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.talentPoolPage.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchCandidates(activeQuery, selectedSkill || undefined)}
            disabled={loading}
            title={t.talentPoolPage.refresh}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{t.bulkUpload.openButton}</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174726] flex items-center justify-center shrink-0 border border-emerald-100/60">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.talentPoolPage.totalTalents}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.total}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100/60">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.talentPoolPage.avgExperience}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.avg} {t.common.years}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100/60">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.talentPoolPage.seniorLevel}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.seniors} {t.talentPoolPage.candidatesCount}
            </p>
          </div>
        </div>
      </div>

      {/* AI Semantic Search Box */}
      <div className="bg-gradient-to-r from-emerald-50/60 via-teal-50/40 to-slate-50 p-4 sm:p-5 rounded-3xl border border-emerald-100/80 shadow-2xs space-y-3">
        <form onSubmit={handleAiSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder={t.talentPoolPage.semanticSearchPlaceholder}
              className="w-full pl-9 pr-9 py-2.5 text-xs rounded-2xl border border-emerald-200/80 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] shadow-2xs"
            />
            {aiQuery && (
              <button
                type="button"
                onClick={() => setAiQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-2xl shadow-sm hover:shadow transition-all cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>{t.talentPoolPage.aiSearchBtn}</span>
            </button>

            {(activeQuery || selectedSkill || expFilter !== 'ALL') && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-2xl transition-colors cursor-pointer"
              >
                {t.talentPoolPage.clearSearch}
              </button>
            )}
          </div>
        </form>

        {/* Filter Chips: Skills & Experience */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3" />
            <span>Skills:</span>
          </span>

          {POPULAR_SKILLS.map((skill) => {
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

          {/* Exp filters */}
          <div className="flex items-center gap-1 p-0.5 bg-white/80 rounded-xl border border-slate-200/80">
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

      {/* Active Search Summary */}
      {activeQuery && (
        <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-xs text-[#174726]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>
              AI Semantic search for: <strong>"{activeQuery}"</strong> ({displayedCandidates.length} matches)
            </span>
          </div>
          <button
            onClick={() => {
              setActiveQuery('');
              setAiQuery('');
            }}
            className="text-xs font-bold hover:underline cursor-pointer"
          >
            {t.talentPoolPage.clearSearch}
          </button>
        </div>
      )}

      {/* Candidates List Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
              <Skeleton className="h-4 w-full" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-6 w-16 rounded-lg" />
                <Skeleton className="h-6 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedCandidates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<Users className="w-8 h-8 text-[#174726]" />}
            title={candidates.length === 0 ? t.talentPoolPage.noTalentsFound : t.jobsPage.noMatchingJobs}
            description={
              candidates.length === 0
                ? t.talentPoolPage.noTalentsFoundDesc
                : t.jobsPage.noMatchingJobsDesc
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedCandidates.map((candidate) => {
            const data = candidate.parsedData;
            const fullName = data?.fullName || candidate.originalFilename;
            const expYears = data?.totalYearsExperience;
            const edu = data?.highestEducationLevel;
            const email = data?.email;

            // Extract skills list
            const skills: string[] = [
              ...(data?.skills?.languages || []),
              ...(data?.skills?.frameworks || []),
              ...(data?.skills?.databases || []),
              ...(data?.skills?.cloud || []),
              ...(data?.skills?.tools || []),
            ];

            const isSelected = selectedIds.has(candidate.id);

            return (
              <div
                key={candidate.id}
                className={`group bg-white rounded-2xl border transition-all p-5 flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#1d522e] ring-2 ring-[#1d522e]/10 bg-emerald-50/20 shadow-xs'
                    : 'border-slate-200/80 hover:border-[#1d522e]/40 hover:shadow-md'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top: Avatar, Name & Email + Checkbox */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                        {fullName ? fullName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#174726] transition-colors truncate">
                          {fullName}
                        </h3>
                        {email && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{email}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSelectCandidate(candidate.id)}
                      title={isSelected ? 'Bỏ chọn' : 'Chọn ứng viên'}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1d522e] border-[#1d522e] text-white shadow-2xs'
                          : 'border-slate-300 hover:border-[#1d522e] bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  </div>

                  {/* Criteria badges: Experience & Education */}
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                      <Clock className="w-3 h-3 text-[#1d522e]" />
                      <span>{formatYearsExperience(expYears)} {t.common.years}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-100 font-medium">
                      <GraduationCap className="w-3 h-3 text-indigo-600" />
                      <span>{edu || t.common.notSpecified}</span>
                    </span>
                  </div>

                  {/* Skills tags */}
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t.talentPoolPage.topSkills} ({skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.slice(0, 5).map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                        >
                          {skill}
                        </span>
                      ))}
                      {skills.length > 5 && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500">
                          +{skills.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <span className="text-[11px] font-medium text-slate-400">
                    {new Date(candidate.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-2">
                    {/* Delete Candidate Button */}
                    {confirmDeleteId === candidate.id ? (
                      <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-full px-2.5 py-1 animate-in fade-in">
                        <button
                          type="button"
                          disabled={deletingId === candidate.id}
                          onClick={() => handleDeleteCandidate(candidate.id)}
                          className="text-[11px] font-bold text-rose-700 hover:text-rose-900 cursor-pointer whitespace-nowrap"
                        >
                          {deletingId === candidate.id ? 'Đang xóa...' : lang === 'vi' ? 'Xác nhận xóa' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                          title="Hủy"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(candidate.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title={lang === 'vi' ? 'Xóa ứng viên' : 'Delete candidate'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    {/* Primary Button: Xem chi tiết CV (Mở trực tiếp trang PDF) */}
                    <button
                      type="button"
                      onClick={() => {
                        setModalDefaultTab('pdf');
                        setSelectedResume(candidate);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 hover:border-emerald-300 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                      title={t.talentPoolPage.viewFullResume}
                    >
                      <Eye className="w-3.5 h-3.5 text-[#1d522e]" />
                      <span>{t.talentPoolPage.viewFullResume}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && candidates.length > 0 && (
        <LoadMoreButton
          shown={candidates.length}
          total={poolTotal}
          loading={loadingMore}
          onClick={() => fetchCandidates(activeQuery, selectedSkill || undefined, poolPage + 1)}
        />
      )}

      {/* Floating Selection Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 border border-slate-700/80 animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-5 h-5 rounded-full bg-[#1d522e] text-white flex items-center justify-center font-bold text-[11px]">
              {selectedIds.size}
            </span>
            <span className="font-medium text-slate-200">
              {lang === 'vi' ? 'ứng viên được chọn' : 'candidates selected'}
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <button
            type="button"
            onClick={handleOpenAddToScreeningModal}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Thêm vào đợt lọc hồ sơ' : 'Add to Screening'}</span>
          </button>

          {/* Bulk Delete Button */}
          {confirmBulkDelete ? (
            <div className="flex items-center gap-1.5 bg-rose-950/80 border border-rose-600/60 rounded-xl px-2.5 py-1 animate-in fade-in">
              <span className="text-[11px] text-rose-200 font-semibold">
                {lang === 'vi' ? `Xóa ${selectedIds.size} ứng viên?` : `Delete ${selectedIds.size}?`}
              </span>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={handleBulkDelete}
                className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {isBulkDeleting ? '...' : lang === 'vi' ? 'Xóa' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(false)}
                className="p-0.5 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600/70 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
              title="Xóa tất cả ứng viên đang được chọn"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Xóa đã chọn' : 'Delete selected'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            {lang === 'vi' ? 'Bỏ chọn' : 'Deselect'}
          </button>
        </div>
      )}

      {/* Add To Screening Modal */}
      {isAddToScreeningModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5 text-[#1d522e]" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {lang === 'vi' ? 'Thêm vào đợt lọc hồ sơ' : 'Add to Screening Campaign'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'vi'
                      ? `Chọn đợt lọc để so sánh ${selectedIds.size} ứng viên với JD mà không cần tải lại PDF`
                      : `Select campaign to compare ${selectedIds.size} candidates with JD`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddToScreeningModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-2.5">
              {loadingScreenings ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-2xl" />
                  ))}
                </div>
              ) : screenings.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  {lang === 'vi' ? 'Chưa có chiến dịch lọc nào được tạo' : 'No screening campaigns found'}
                </div>
              ) : (
                screenings.map((s) => {
                  const isChecked = selectedScreeningId === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedScreeningId(s.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isChecked
                          ? 'border-[#1d522e] bg-emerald-50/50 shadow-2xs'
                          : 'border-slate-200/80 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {s.name}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                          <Briefcase className="w-3 h-3 text-[#1d522e] shrink-0" />
                          <span className="truncate">{s.jdTitle}</span>
                        </p>
                      </div>

                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isChecked ? 'border-[#1d522e] bg-[#1d522e] text-white' : 'border-slate-300'
                        }`}
                      >
                        {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddToScreeningModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-full cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={!selectedScreeningId || isSubmittingImport || screenings.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingImport ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.importTalent.importingBtn}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{t.importTalent.importBtn}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Parsed Resume Modal */}
      <ParsedResumeModal
        isOpen={selectedResume !== null}
        resume={selectedResume}
        defaultTab={modalDefaultTab}
        onClose={() => setSelectedResume(null)}
        onDelete={(id) => {
          setSelectedResume(null);
          setModalDeleteId(id);
        }}
      />
      <ConfirmDialog
        open={modalDeleteId !== null}
        onClose={() => setModalDeleteId(null)}
        onConfirm={() => {
          const id = modalDeleteId;
          // Đóng hộp thoại trước để toast kết quả không bị nền tối che
          setModalDeleteId(null);
          if (id !== null) handleDeleteCandidate(id);
        }}
        title={t.resumes.deleteModalTitle}
        message={t.resumes.deleteModalMessage}
        confirmLabel={t.common.delete}
        danger
      />
      {/* N13: tải nhiều CV vào kho, xong thì tải lại danh sách */}
      <BulkResumeUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onFinished={(succeeded) => {
          if (succeeded > 0) fetchCandidates(activeQuery, selectedSkill || undefined);
        }}
      />
    </div>
  );
};

export default TalentPoolPage;
