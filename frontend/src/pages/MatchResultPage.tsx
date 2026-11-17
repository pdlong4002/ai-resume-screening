import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Printer,
  Calendar,
  FileText,
  Briefcase,
  Layers,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { matchingService } from '../services';
import type { MatchResponse } from '../types';
import {
  ScoreCircle,
  ScoreBreakdownBars,
  SkillsComparisonColumns,
  AiExplanationCard,
  WhatIfSimulator,
  ScoreHistoryCard,
  AnimatedNumber,
} from '../components/Match';
import { CardSkeleton, ConfirmModal } from '../common';
import { useAuthStore, useLanguageStore } from '../store';

export const MatchResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguageStore();

  const [match, setMatch] = useState<MatchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [simulatorRefreshKey, setSimulatorRefreshKey] = useState(0);
  const [isSavingClaim, setIsSavingClaim] = useState(false);
  const { user } = useAuthStore();
  // Chỉ ứng viên (chủ CV) mới tự xác nhận skill; backend vẫn kiểm tra quyền
  const canClaim = user?.role === 'CANDIDATE';

  useEffect(() => {
    if (!id) return;

    const fetchMatch = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const data = await matchingService.getMatchById(id);
        setMatch(data);
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to load match result');
        toast.error(err.message || 'Failed to load match result');
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatch();
  }, [id]);

  // N1d: bật / tắt một skill tự xác nhận. Điểm chính thức không đổi, chỉ cập nhật "điểm nếu tính skill tự xác nhận".
  const handleToggleClaim = async (skill: string) => {
    if (!match || isSavingClaim) return;
    const current = match.claimedSkills ?? [];
    const isClaimed = current.some((s) => s.toLowerCase() === skill.toLowerCase());
    const next = isClaimed
      ? current.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      : [...current, skill];
    try {
      setIsSavingClaim(true);
      const res = await matchingService.updateClaimedSkills(match.id, next);
      setMatch({
        ...match,
        claimedSkills: res.claimedSkills,
        scoreWithClaims: res.claimedSkills.length > 0 ? res.simulatedScore : null,
      });
      setSimulatorRefreshKey((k) => k + 1);
      if (!isClaimed) toast.success(t.whatIf.claimSaved);
    } catch (err: any) {
      toast.error(err.message || t.whatIf.claimFailed);
    } finally {
      setIsSavingClaim(false);
    }
  };

  const handleDelete = async () => {
    if (!match) return;
    try {
      setIsDeleting(true);
      await matchingService.deleteMatch(match.id);
      toast.success(t.matchHistory.deleteSuccess);
      navigate('/history', { replace: true });
    } catch (err: any) {
      toast.error(err.message || t.matchHistory.deleteFailed);
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-12">
        <div className="flex items-center gap-3 pb-4 border-b border-emerald-100">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 animate-pulse" />
          <div className="space-y-1">
            <div className="w-48 h-5 bg-emerald-50 rounded-md animate-pulse" />
            <div className="w-64 h-3 bg-emerald-50/70 rounded-md animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <CardSkeleton />
          <div className="md:col-span-2">
            <CardSkeleton />
          </div>
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !match) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">{t.matchResult.notFoundTitle}</h2>
          <p className="text-xs text-slate-500">
            {errorMessage || t.matchResult.notFoundDesc}
          </p>
        </div>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/history"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-2xl transition-colors"
          >
            {t.matchResult.goToHistory}
          </Link>
          <Link
            to="/new-match"
            className="px-5 py-2.5 bg-[#2e7d52] hover:bg-[#256643] text-white text-xs font-semibold rounded-2xl shadow-md shadow-emerald-800/15 transition-all"
          >
            {t.matchResult.startNewMatch}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-100/80">
        <div className="flex items-center gap-3.5">
          <Link
            to="/history"
            className="p-2.5 rounded-2xl border border-emerald-200/70 bg-white hover:bg-emerald-50/60 text-slate-600 transition-colors shadow-2xs"
            title={t.matchResult.backToHistory}
          >
            <ArrowLeft className="w-4 h-4 text-emerald-800" />
          </Link>

          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {t.matchResult.analysisNumber} #{match.id}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] font-bold">
                {t.matchResult.formula} {match.formulaVersion || 'v1'}
              </span>
            </div>

            {/* Sub details */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                <strong className="text-slate-800 font-semibold">{match.jdTitle}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-600">{match.resumeFilename}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>{new Date(match.createdAt).toLocaleDateString()}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-emerald-200/80 hover:bg-emerald-50/50 text-slate-700 text-xs font-semibold rounded-2xl transition-all cursor-pointer shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t.matchResult.printReport}</span>
          </button>

          <button
            onClick={() => setIsDeleteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-2xl transition-all cursor-pointer shadow-2xs"
            title={t.common.delete}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
            <span>{t.common.delete}</span>
          </button>

          <button
            onClick={() => navigate('/new-match')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2e7d52] hover:bg-[#256643] text-white text-xs font-semibold rounded-2xl shadow-md shadow-emerald-800/15 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
            <span>{t.matchResult.newMatch}</span>
          </button>
        </div>
      </div>

      {/* Main Score & Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Overall Circular Score */}
        <div className="bg-white rounded-3xl border border-emerald-100/80 p-7 shadow-xs flex flex-col items-center justify-center text-center space-y-3">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            {t.matchResult.overallCompatibility}
          </span>
          <ScoreCircle score={match.score} size={150} strokeWidth={11} />
          <p className="text-[11px] text-slate-400 max-w-[200px] leading-relaxed">
            {t.matchResult.compositeScoreDesc}
          </p>
          {match.scoreWithClaims != null && (
            <div
              className="w-full rounded-2xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-left"
              title={t.whatIf.scoreWithClaimsHint}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                {t.whatIf.scoreWithClaims}
              </div>
              <div className="text-lg font-extrabold text-sky-800">
                <AnimatedNumber value={match.scoreWithClaims} /> / 100
              </div>
              <div className="text-[10px] text-sky-700/80 leading-snug">{t.whatIf.scoreWithClaimsHint}</div>
            </div>
          )}
        </div>

        {/* Right: 4-Component Breakdown Bars */}
        <div className="md:col-span-2 bg-white rounded-3xl border border-emerald-100/80 p-7 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {t.matchResult.scoringBreakdown}
              </h3>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50/80 px-2 py-0.5 rounded-full border border-emerald-100">
              {t.matchResult.deterministicWeights}
            </span>
          </div>

          <ScoreBreakdownBars
            breakdown={match.breakdown}
            weightsUsed={match.weightsUsed}
          />
        </div>
      </div>

      {/* Detailed Skill Matrix Comparison (3 Columns) */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {t.matchResult.skillMatrixTitle}
          </h3>
          <p className="text-xs text-slate-500">
            {t.matchResult.skillMatrixDesc}
          </p>
        </div>

        <SkillsComparisonColumns
          matchedSkills={match.matchedSkills || []}
          partialSkills={match.partialSkills || []}
          missingSkills={match.missingSkills || []}
          claimedSkills={match.claimedSkills || []}
          canClaim={canClaim}
          onToggleClaim={handleToggleClaim}
          skillEvidence={match.skillEvidence}
        />
      </div>

      {/* What-If Simulator (N1): engine tính lại điểm, không gọi AI */}
      <WhatIfSimulator
        matchId={match.id}
        claimedSkills={match.claimedSkills || []}
        canClaim={canClaim}
        onToggleClaim={handleToggleClaim}
        refreshKey={simulatorRefreshKey}
      />

      {/* N10b: điểm của JD này qua các phiên bản CV */}
      <ScoreHistoryCard resumeId={match.resumeId} jdId={match.jdId} />

      {/* AI Grounded Explanation Card */}
      <AiExplanationCard explanation={match.explanation} />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title={t.matchHistory.deleteMatchTitle}
        message={`${t.matchHistory.deleteMatchMessage} (${match.jdTitle})`}
        confirmText={t.matchHistory.deleteMatchConfirm}
        cancelText={t.common.cancel}
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
};

export default MatchResultPage;
