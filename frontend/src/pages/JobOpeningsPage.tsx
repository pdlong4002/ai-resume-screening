import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  RefreshCw,
  Clock,
  GraduationCap,
  Sparkles,
  Trash2,
  Eye,
  Rocket,
  CheckCircle2,
  Layers,
  X,
  FileText,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { jdService } from '../services';
import type { JdResponse, JdSampleResponse } from '../types';
import { ConfirmModal, EmptyState, Skeleton, Portal } from '../common';
import { JobDescriptionModal, JdApplicantsModal } from '../components/JD';
import { useLanguageStore } from '../store';

export const JobOpeningsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, lang } = useLanguageStore();

  const [jds, setJds] = useState<JdResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'CUSTOM' | 'SAMPLE'>('ALL');

  // Job Description Modal
  const [selectedJdId, setSelectedJdId] = useState<number | null>(null);

  // Applicants Modal
  const [applicantsModalJd, setApplicantsModalJd] = useState<JdResponse | null>(null);

  // Delete modal state
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Create JD Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'sample' | 'custom'>('sample');
  const [sampleJds, setSampleJds] = useState<JdSampleResponse[]>([]);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [selectedSampleId, setSelectedSampleId] = useState<number | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchJds = async () => {
    setLoading(true);
    try {
      const response = await jdService.getMyJobDescriptions();
      setJds(response || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load job openings';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJds();
  }, []);

  // Fetch sample JDs when create modal is opened
  useEffect(() => {
    if (!isCreateModalOpen) return;
    setLoadingSamples(true);
    jdService
      .getSampleJds()
      .then((data) => setSampleJds(data || []))
      .catch(() => toast.error('Failed to load sample JDs'))
      .finally(() => setLoadingSamples(false));
  }, [isCreateModalOpen]);

  const handleDeleteJd = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await jdService.deleteJobDescription(deleteId);
      toast.success('Job description deleted successfully');
      setJds((prev) => prev.filter((j) => j.id !== deleteId));
      setDeleteId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete job description';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (jd: JdResponse) => {
    const nextStatus = jd.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    try {
      await jdService.updateJdStatus(jd.id, nextStatus);
      toast.success(
        lang === 'vi'
          ? 'Đã cập nhật trạng thái tuyển dụng thành công!'
          : 'Hiring status updated successfully!'
      );
      setJds((prev) =>
        prev.map((item) => (item.id === jd.id ? { ...item, status: nextStatus } : item))
      );
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleCreateJd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createMode === 'sample' && !selectedSampleId) {
      toast.error('Please choose a sample JD to continue');
      return;
    }
    if (createMode === 'custom' && !customText.trim()) {
      toast.error('Please enter job description text');
      return;
    }

    setIsSubmitting(true);
    try {
      const newJd = await jdService.createJobDescription({
        sampleId: createMode === 'sample' ? selectedSampleId || undefined : undefined,
        title: createMode === 'custom' ? customTitle.trim() || undefined : undefined,
        text: createMode === 'custom' ? customText.trim() : undefined,
      });

      toast.success('Job description created and analyzed successfully!');
      setJds((prev) => [newJd, ...prev]);
      setIsCreateModalOpen(false);
      // Reset form
      setCustomTitle('');
      setCustomText('');
      setSelectedSampleId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create job description';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredJds = useMemo(() => {
    return jds.filter((jd) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        jd.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        jd.rawText.toLowerCase().includes(searchQuery.toLowerCase().trim());

      const matchesSource =
        sourceFilter === 'ALL' ||
        (sourceFilter === 'SAMPLE' && jd.sourceType === 'SAMPLE') ||
        (sourceFilter === 'CUSTOM' && jd.sourceType !== 'SAMPLE');

      return matchesSearch && matchesSource;
    });
  }, [jds, searchQuery, sourceFilter]);

  const stats = useMemo(() => {
    const total = jds.length;
    const samples = jds.filter((j) => j.sourceType === 'SAMPLE').length;
    const custom = total - samples;
    return { total, samples, custom };
  }, [jds]);

  const formatExperience = (years: number | null | undefined) => {
    if (years == null) return t.common.notSpecified;
    if (years === 0) return t.common.fresher;
    if (lang === 'vi') return `${years} ${t.common.years}`;
    return `${years} ${years === 1 ? 'Year' : 'Years'}`;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            {t.jobsPage.pageTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.jobsPage.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchJds}
            disabled={loading}
            title={t.jobsPage.refreshList}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>{t.jobsPage.createNewJd}</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174726] flex items-center justify-center shrink-0 border border-emerald-100/60">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.jobsPage.totalOpenings}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.total}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100/60">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.jobsPage.customBadge}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.custom}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100/60">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.jobsPage.sampleJdCount}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.samples}
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.jobsPage.searchPlaceholder}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] shadow-2xs transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl self-start sm:self-auto text-xs">
          <button
            type="button"
            onClick={() => setSourceFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              sourceFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.common.all}
          </button>
          <button
            type="button"
            onClick={() => setSourceFilter('CUSTOM')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              sourceFilter === 'CUSTOM'
                ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.jobsPage.customBadge}
          </button>
          <button
            type="button"
            onClick={() => setSourceFilter('SAMPLE')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              sourceFilter === 'SAMPLE'
                ? 'bg-white text-purple-800 shadow-2xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.jobsPage.sampleBadge}
          </button>
        </div>
      </div>

      {/* JDs List Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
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
      ) : filteredJds.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<Briefcase className="w-8 h-8 text-[#174726]" />}
            title={jds.length === 0 ? t.jobsPage.noJobsYet : t.jobsPage.noMatchingJobs}
            description={
              jds.length === 0 ? t.jobsPage.noJobsYetDesc : t.jobsPage.noMatchingJobsDesc
            }
            actionText={jds.length === 0 ? t.jobsPage.createNewJd : undefined}
            onAction={jds.length === 0 ? () => setIsCreateModalOpen(true) : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJds.map((jd) => {
            const parsed = jd.parsedData;
            const required =
              parsed?.requiredSkills || jd.requiredSkills?.map((s) => s.canonicalName) || [];
            const preferred =
              parsed?.preferredSkills || jd.preferredSkills?.map((s) => s.canonicalName) || [];
            const minYears = parsed?.minYears ?? jd.minYears;
            const educationLevel = parsed?.educationLevel ?? jd.educationLevel;

            return (
              <div
                key={jd.id}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#1d522e]/40 hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top line: Title & Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      onClick={() => setSelectedJdId(jd.id)}
                      className="text-sm font-bold text-slate-900 group-hover:text-[#174726] transition-colors leading-snug line-clamp-2 cursor-pointer flex-1"
                      title={jd.title}
                    >
                      {jd.title}
                    </h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(jd)}
                        title={t.jobsPage.toggleStatus}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          jd.status === 'CLOSED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            : 'bg-emerald-50 text-[#174726] border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1'
                        }`}
                      >
                        {jd.status !== 'CLOSED' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        )}
                        <span>{jd.status === 'CLOSED' ? t.jobsPage.statusClosed : t.jobsPage.statusOpen}</span>
                      </button>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          jd.sourceType === 'SAMPLE'
                            ? 'bg-purple-50 text-purple-700 border border-purple-100'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                        }`}
                      >
                        {jd.sourceType === 'SAMPLE' ? t.jobsPage.sampleBadge : t.jobsPage.customBadge}
                      </span>

                      <button
                        type="button"
                        onClick={() => setDeleteId(jd.id)}
                        title={t.common.delete}
                        className="w-6 h-6 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Criteria Pills: Experience & Education */}
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 rounded-lg border border-slate-100">
                      <Clock className="w-3 h-3 text-[#1d522e]" />
                      <span>{formatExperience(minYears)}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 rounded-lg border border-slate-100">
                      <GraduationCap className="w-3 h-3 text-indigo-600" />
                      <span>{educationLevel || t.common.notSpecified}</span>
                    </span>
                  </div>

                  {/* Required Skills Chips */}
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

                {/* Bottom Actions Card Bar - Clean & Perfectly Balanced */}
                <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedJdId(jd.id)}
                      className="h-8 px-3 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title={t.jobsPage.viewDetails}
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t.jobsPage.viewDetails}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setApplicantsModalJd(jd)}
                      className={`h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        (jd.applicationsCount || 0) > 0
                          ? 'bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 shadow-2xs font-bold'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/60'
                      }`}
                      title={t.jobsPage.viewApplicants}
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[#1d522e]" />
                      <span>
                        {t.jobsPage.viewApplicants} ({jd.applicationsCount || 0})
                      </span>
                    </button>
                  </div>

                  {/* 1-Click Launch Screening Campaign */}
                  <button
                    type="button"
                    onClick={() => navigate(`/screenings/new?jdId=${jd.id}`)}
                    className="h-8 px-3.5 rounded-full text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white shadow-2xs hover:shadow-xs hover:-translate-y-0.5 inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                    title={t.jobsPage.startScreening}
                  >
                    <Rocket className="w-3.5 h-3.5 text-emerald-200" />
                    <span>{t.jobsPage.startScreening}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteId !== null}
        title={t.jobsPage.deleteJdTitle}
        message={t.jobsPage.deleteJdMessage}
        confirmText={t.jobsPage.deleteJdConfirm}
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteJd}
        onCancel={() => setDeleteId(null)}
      />

      {/* Job Description View Modal */}
      <JobDescriptionModal
        isOpen={selectedJdId !== null}
        onClose={() => setSelectedJdId(null)}
        jdId={selectedJdId}
      />

      {/* Jd Applicants Modal */}
      <JdApplicantsModal
        isOpen={applicantsModalJd !== null}
        onClose={() => setApplicantsModalJd(null)}
        jd={applicantsModalJd}
      />

      {/* Create New Job Opening Modal */}
      {isCreateModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="absolute inset-0" onClick={() => setIsCreateModalOpen(false)} />

            <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
              {/* Header */}
              <div className="p-5 md:p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] flex items-center justify-center">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-bold text-slate-900">
                      {t.jobsPage.createNewJd}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {t.newScreening.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mode Toggle */}
              <div className="px-6 pt-4">
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCreateMode('sample')}
                    className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                      createMode === 'sample'
                        ? 'bg-white text-[#174726] font-bold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {t.newScreening.sampleJds}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateMode('custom')}
                    className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                      createMode === 'custom'
                        ? 'bg-white text-[#174726] font-bold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {t.newScreening.pasteCustomJd}
                  </button>
                </div>
              </div>

              {/* Body */}
              <form onSubmit={handleCreateJd} className="p-6 space-y-4 overflow-y-auto flex-1">
                {createMode === 'sample' ? (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                      {t.newScreening.sampleJdsDesc}
                    </p>

                    {loadingSamples ? (
                      <div className="space-y-2 py-4">
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {sampleJds.map((sample) => {
                          const isSelected = selectedSampleId === sample.id;
                          return (
                            <div
                              key={sample.id}
                              onClick={() => setSelectedSampleId(sample.id)}
                              className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                                isSelected
                                  ? 'border-[#1d522e] bg-[#c8eac2]/25 shadow-2xs ring-1 ring-[#1d522e]'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div>
                                <h4 className="font-bold text-slate-900">
                                  {sample.title}
                                </h4>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {sample.minYears ? `${sample.minYears} ${t.common.years}` : t.common.fresher} • {sample.educationLevel || 'N/A'}
                                </p>
                              </div>
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-[#1d522e]" />}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {t.newScreening.jobPositionTitle}
                      </label>
                      <input
                        type="text"
                        value={customTitle}
                        onChange={(e) => setCustomTitle(e.target.value)}
                        placeholder={t.newScreening.jobTitlePlaceholder}
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {t.newScreening.jdContent}
                      </label>
                      <textarea
                        rows={6}
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        placeholder={t.newScreening.jdContentPlaceholder}
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] leading-relaxed"
                        required
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        {t.newScreening.jdContentHelp}
                      </p>
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>AI Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t.jobsPage.createNewJd}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};

export default JobOpeningsPage;
