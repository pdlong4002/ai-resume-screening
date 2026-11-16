import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  X,
  Users,
  Search,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
  Loader2,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, screeningService } from '../../services';
import type { ResumeResponse } from '../../types';
import { Skeleton } from '../../common';
import { useLanguageStore } from '../../store';
import { formatYearsExperience } from '../../utils';

interface ImportTalentModalProps {
  isOpen: boolean;
  onClose: () => void;
  screeningId: number;
  existingResumeIds: number[];
  onSuccess: (batchTaskId?: number | null) => void;
}

export const ImportTalentModal: React.FC<ImportTalentModalProps> = ({
  isOpen,
  onClose,
  screeningId,
  existingResumeIds,
  onSuccess,
}) => {
  const { t } = useLanguageStore();

  const [candidates, setCandidates] = useState<ResumeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expFilter, setExpFilter] = useState<'ALL' | 'FRESHER' | 'MID' | 'SENIOR'>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load talent pool candidates
  const fetchTalentPool = useCallback(async () => {
    setLoading(true);
    try {
      // Tối đa 100 CV gần nhất (giới hạn page size của backend)
      const data = await resumeService.getTalentPool({ page: 1, size: 100 });
      setCandidates(data?.items || []);
    } catch {
      toast.error('Failed to load candidate talent pool');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchTalentPool();
      setSelectedIds(new Set());
      setSearchQuery('');
      setExpFilter('ALL');
    }
  }, [isOpen, fetchTalentPool]);

  // Existing set of resume IDs already in this screening
  const existingSet = useMemo(() => new Set(existingResumeIds), [existingResumeIds]);

  // Filter candidates by search query and experience
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      // Experience filter
      const exp = c.parsedData?.totalYearsExperience ?? 0;
      if (expFilter === 'FRESHER' && exp >= 1) return false;
      if (expFilter === 'MID' && (exp < 1 || exp >= 3)) return false;
      if (expFilter === 'SENIOR' && exp < 3) return false;

      // Text search filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const name = c.parsedData?.fullName?.toLowerCase() || '';
      const email = c.parsedData?.email?.toLowerCase() || '';
      const filename = c.originalFilename?.toLowerCase() || '';

      const skills = c.parsedData?.skills;
      const allSkills = [
        ...(skills?.languages || []),
        ...(skills?.frameworks || []),
        ...(skills?.databases || []),
        ...(skills?.cloud || []),
        ...(skills?.tools || []),
        ...(skills?.other || []),
      ].join(' ').toLowerCase();

      return name.includes(q) || email.includes(q) || filename.includes(q) || allSkills.includes(q);
    });
  }, [candidates, searchQuery, expFilter]);

  // Available (not yet added) candidate IDs in current filtered list
  const availableFilteredIds = useMemo(() => {
    return filteredCandidates
      .filter((c) => !existingSet.has(c.id))
      .map((c) => c.id);
  }, [filteredCandidates, existingSet]);

  const allAvailableSelected =
    availableFilteredIds.length > 0 &&
    availableFilteredIds.every((id) => selectedIds.has(id));

  // Toggle single selection
  const toggleSelect = (id: number) => {
    if (existingSet.has(id)) return;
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

  // Toggle select all available
  const handleToggleSelectAll = () => {
    if (allAvailableSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        availableFilteredIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        availableFilteredIds.forEach((id) => next.add(id));
        return next;
      });
    }
  };

  // Submit import
  const handleImport = async () => {
    if (selectedIds.size === 0) return;
    setIsSubmitting(true);
    try {
      const idsToImport = Array.from(selectedIds);
      const res = await screeningService.importResumes(screeningId, idsToImport);

      const msg = t.importTalent.importSuccess.replace('{count}', String(res.acceptedFiles || idsToImport.length));
      toast.success(msg);

      onSuccess(res.batchTaskId);
      onClose();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to import candidates';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-[#1d522e]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {t.importTalent.modalTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.importTalent.modalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Experience Filters */}
        <div className="p-6 py-4 bg-slate-50/70 border-b border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.importTalent.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2 bg-white text-xs text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all shadow-2xs"
              />
            </div>

            {/* Experience Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              <Filter className="w-3.5 h-3.5 text-slate-400 mr-1 hidden sm:block" />
              {[
                { key: 'ALL', label: t.talentPoolPage.allExperience },
                { key: 'FRESHER', label: '< 1 yr' },
                { key: 'MID', label: '1–3 yrs' },
                { key: 'SENIOR', label: '3+ yrs' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setExpFilter(tab.key as any)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    expFilter === tab.key
                      ? 'bg-[#1d522e] text-white shadow-2xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Select All bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                disabled={availableFilteredIds.length === 0}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174726] hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer"
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                    allAvailableSelected
                      ? 'bg-[#1d522e] border-[#1d522e] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {allAvailableSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span>
                  {allAvailableSelected
                    ? t.importTalent.deselectAll
                    : t.importTalent.selectAll}
                </span>
              </button>
              <span className="text-slate-300">|</span>
              <span>
                {filteredCandidates.length} {t.talentPoolPage.candidatesCount}
              </span>
            </div>

            {selectedIds.size > 0 && (
              <span className="font-bold text-[#174726] bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {t.importTalent.selectedCount.replace('{count}', String(selectedIds.size))}
              </span>
            )}
          </div>
        </div>

        {/* Candidate List Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 divide-y divide-slate-100/80">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                  <Skeleton className="w-5 h-5 rounded" />
                  <Skeleton className="w-10 h-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-64" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {t.importTalent.noMatchingCandidates}
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {t.importTalent.emptyPoolTip}
              </p>
            </div>
          ) : (
            filteredCandidates.map((candidate) => {
              const isAlreadyAdded = existingSet.has(candidate.id);
              const isSelected = selectedIds.has(candidate.id);
              const parsed = candidate.parsedData;
              const name = parsed?.fullName || candidate.originalFilename.replace(/\.pdf$/i, '');
              const email = parsed?.email;
              const expYears = parsed?.totalYearsExperience;
              const edu = parsed?.highestEducationLevel;

              const skills = parsed?.skills;
              const skillTags = [
                ...(skills?.languages || []),
                ...(skills?.frameworks || []),
                ...(skills?.databases || []),
              ].slice(0, 5);

              return (
                <div
                  key={candidate.id}
                  onClick={() => !isAlreadyAdded && toggleSelect(candidate.id)}
                  className={`pt-2.5 first:pt-0 p-3.5 rounded-2xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                    isAlreadyAdded
                      ? 'bg-slate-50/60 border-slate-200/60 opacity-65 cursor-not-allowed'
                      : isSelected
                      ? 'bg-emerald-50/50 border-[#1d522e]/40 shadow-xs cursor-pointer'
                      : 'bg-white hover:bg-slate-50/80 border-slate-200/80 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Checkbox */}
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isAlreadyAdded
                          ? 'border-slate-300 bg-slate-200 text-slate-400'
                          : isSelected
                          ? 'bg-[#1d522e] border-[#1d522e] text-white shadow-2xs'
                          : 'border-slate-300 bg-white hover:border-[#1d522e]'
                      }`}
                    >
                      {(isSelected || isAlreadyAdded) && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    {/* Candidate Avatar */}
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center font-bold text-sm shrink-0">
                      {name.charAt(0).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs md:text-sm text-slate-900 truncate">
                          {name}
                        </span>
                        {isAlreadyAdded && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-600">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            {t.importTalent.alreadyInScreening}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                        {email && <span className="truncate">{email}</span>}
                        <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatYearsExperience(expYears)} {t.common.years}
                        </span>
                        {edu && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <GraduationCap className="w-3 h-3 text-slate-400" />
                            {edu}
                          </span>
                        )}
                      </div>

                      {/* Skills Chips */}
                      {skillTags.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-1.5">
                          {skillTags.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50/70 text-[#174726] border border-emerald-100/80"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {selectedIds.size > 0 ? (
              <span className="font-semibold text-slate-700">
                {t.importTalent.selectedCount.replace('{count}', String(selectedIds.size))}
              </span>
            ) : (
              <span>{t.importTalent.modalSubtitle}</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-full transition-colors cursor-pointer"
            >
              {t.common.cancel}
            </button>

            <button
              type="button"
              onClick={handleImport}
              disabled={selectedIds.size === 0 || isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.importTalent.importingBtn}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {t.importTalent.importBtn} ({selectedIds.size})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
