import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Briefcase,
  Calendar,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  ChevronRight,
  FileCheck2,
  XCircle,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { screeningService } from '../services';
import type { ScreeningResponse } from '../types';
import { ConfirmModal, EmptyState, Skeleton } from '../common';
import { JobDescriptionModal } from '../components/JD';
import { useLanguageStore } from '../store';

export const ScreeningsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguageStore();

  const [screenings, setScreenings] = useState<ScreeningResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PENDING'>('ALL');

  // Delete modal state
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Job Description Modal state
  const [selectedJdId, setSelectedJdId] = useState<number | null>(null);

  const fetchScreenings = async () => {
    setLoading(true);
    try {
      const response = await screeningService.getMyScreenings(1, 100);
      setScreenings(response.items || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load screening campaigns';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScreenings();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await screeningService.deleteScreening(deleteId);
      toast.success('Campaign deleted successfully');
      setScreenings((prev) => prev.filter((s) => s.id !== deleteId));
      setDeleteId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete campaign';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = async (e: React.MouseEvent, screeningId: number, name: string) => {
    e.stopPropagation();
    try {
      toast.info('Generating CSV report...');
      const blob = await screeningService.exportScreeningCsv(screeningId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screening-${screeningId}-${name.toLowerCase().replace(/\s+/g, '-')}-results.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded CSV report successfully!');
    } catch {
      toast.error('Failed to export CSV report');
    }
  };

  // Filtered screenings
  const filteredScreenings = useMemo(() => {
    return screenings.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.jdTitle.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [screenings, searchQuery, statusFilter]);

  // Overall statistics
  const stats = useMemo(() => {
    const totalCampaigns = screenings.length;
    const totalResumes = screenings.reduce((sum, s) => sum + (s.totalResumes || 0), 0);
    const totalShortlisted = screenings.reduce((sum, s) => sum + (s.shortlistedCount || 0), 0);
    const inProgressCampaigns = screenings.filter((s) => s.status === 'PENDING').length;
    return { totalCampaigns, totalResumes, totalShortlisted, inProgressCampaigns };
  }, [screenings]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            {t.screeningPage.pageTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.screeningPage.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchScreenings}
            disabled={loading}
            title={t.screeningPage.refreshList}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to="/screenings/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>{t.screening.newCampaignBtn}</span>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174726] flex items-center justify-center shrink-0 border border-emerald-100/60">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.totalCampaigns}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.totalCampaigns}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100/60">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.cvsScreened}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.totalResumes}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#c8eac2]/40 text-[#174726] flex items-center justify-center shrink-0 border border-[#c8eac2]">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.shortlisted}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.totalShortlisted}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100/60">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.screening.inProgressStatus}
            </p>
            <p className="text-lg font-black text-slate-900 leading-tight">
              {stats.inProgressCampaigns}
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.screening.campaignSearchPlaceholder}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-100 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-white text-[#174726] shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.common.all}
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('COMPLETED')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              statusFilter === 'COMPLETED'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.screening.completed}
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              statusFilter === 'PENDING'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.screening.inProgressStatus}
          </button>
        </div>
      </div>

      {/* Campaigns List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-1/2" />
              <div className="flex gap-4 pt-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredScreenings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<Users className="w-8 h-8 text-[#174726]" />}
            title={screenings.length === 0 ? t.screeningPage.noCampaignsYet : t.screeningPage.noMatchingCampaigns}
            description={
              screenings.length === 0
                ? t.screeningPage.noCampaignsYetDesc
                : t.screeningPage.noMatchingCampaignsDesc
            }
            actionText={screenings.length === 0 ? t.screeningPage.createCampaign : undefined}
            onAction={screenings.length === 0 ? () => navigate('/screenings/new') : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filteredScreenings.map((s) => {
            const isCompleted = s.status === 'COMPLETED';

            return (
              <div
                key={s.id}
                onClick={() => navigate(`/screenings/${s.id}`)}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-[#1d522e]/40 hover:shadow-md transition-all p-5 cursor-pointer relative"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left Column: Title & Info */}
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-sm md:text-base font-bold text-slate-900 group-hover:text-[#174726] transition-colors truncate">
                        {s.name}
                      </h3>

                      {/* Status Badge */}
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t.screeningPage.completed}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                          <Clock className="w-3 h-3" />
                          <span>{t.screeningPage.processing}</span>
                        </span>
                      )}
                    </div>

                    {/* JD Title */}
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">JD: {s.jdTitle}</span>
                      {s.jdId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedJdId(s.jdId);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-[#174726] border border-slate-200 hover:border-emerald-200 transition-colors cursor-pointer"
                          title={t.jdModal.quickView}
                        >
                          <Eye className="w-2.5 h-2.5 text-[#1d522e]" />
                          <span>{t.jdModal.quickView}</span>
                        </button>
                      )}
                    </div>

                    {/* Candidate Metrics Pills */}
                    <div className="flex items-center gap-2.5 flex-wrap pt-1 text-xs">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px] flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-500" />
                        <span>{s.totalResumes || 0} {t.screeningPage.total}</span>
                      </span>

                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100 font-semibold text-[11px] flex items-center gap-1">
                        <FileCheck2 className="w-3 h-3 text-emerald-600" />
                        <span>{s.shortlistedCount || 0} {t.screeningPage.shortlisted}</span>
                      </span>

                      <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-100 font-semibold text-[11px] flex items-center gap-1">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        <span>{s.rejectedCount || 0} {t.screeningPage.rejected}</span>
                      </span>

                      <span className="px-2 py-0.5 rounded-lg bg-slate-50 text-slate-500 border border-slate-100 text-[11px] flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{s.pendingCount || 0} {t.screeningPage.pending}</span>
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Date & Actions */}
                  <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div className="text-right hidden sm:block">
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Export CSV button */}
                      <button
                        type="button"
                        onClick={(e) => handleExportCsv(e, s.id, s.name)}
                        title={t.screening.exportCsv}
                        className="p-2 text-slate-400 hover:text-[#174726] hover:bg-[#c8eac2]/40 rounded-xl transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteId(s.id);
                        }}
                        title={t.common.delete}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="p-1 text-slate-300 group-hover:text-[#174726] transition-colors">
                        <ChevronRight className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteId !== null}
        title={t.screeningPage.deleteCampaignTitle}
        message={t.screeningPage.deleteCampaignMessage}
        confirmText={t.screeningPage.deleteCampaignConfirm}
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      {/* Job Description Modal */}
      <JobDescriptionModal
        isOpen={selectedJdId !== null}
        onClose={() => setSelectedJdId(null)}
        jdId={selectedJdId}
      />
    </div>
  );
};

export default ScreeningsPage;
