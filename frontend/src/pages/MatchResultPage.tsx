import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  ArrowLeft,
  Sparkles,
  Printer,
  Calendar,
  FileText,
  Briefcase,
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
  CvRewriteCard,
  WhatIfSimulator,
  ScoreHistoryCard,
  AnimatedNumber,
  NewMatchDialog,
} from '../components/Match';
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, EmptyState, PageHeader, Skeleton } from '../ui';
import { useAuthStore, useLanguageStore } from '../store';
import { JobDescriptionModal } from '../components/JD';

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
  const [matchDialog, setMatchDialog] = useState({ open: false, nonce: 0 });
  // Xem lại JD đã dán / đã chọn khi so khớp
  const [viewJd, setViewJd] = useState(false);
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
      // Đóng hộp xác nhận trước để toast lỗi không bị nền tối che
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
      toast.error(err.message || t.matchHistory.deleteFailed);
    }
  };

  if (isLoading) {
    return (
      <div role="status" aria-label={t.matchResult.loading} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72 lg:col-span-2" />
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (errorMessage || !match) {
    return (
      <EmptyState
        className="mx-auto mt-6 max-w-2xl"
        icon={<AlertCircle className="size-6" />}
        title={t.matchResult.notFoundTitle}
        description={errorMessage || t.matchResult.notFoundDesc}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => navigate('/history')}>
              {t.matchResult.goToHistory}
            </Button>
            <Button onClick={() => navigate('/history?new=1')}>{t.matchResult.startNewMatch}</Button>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader
        breadcrumb={
          <Link to="/history" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.matchResult.backToHistory}
          </Link>
        }
        title={`${t.matchResult.analysisNumber} #${match.id}`}
        badge={
          <Badge tone="brand">
            {t.matchResult.formula} {match.formulaVersion || 'v1'}
          </Badge>
        }
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="size-4 text-brand-700" aria-hidden="true" />
              <span className="sr-only">{t.matchResult.targetJd}:</span>
              <strong className="font-semibold text-ink">{match.jdTitle}</strong>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                leftIcon={<Eye className="size-3.5" aria-hidden="true" />}
                onClick={() => setViewJd(true)}
              >
                {t.jdModal.quickView}
              </Button>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="size-4" aria-hidden="true" />
              <span className="sr-only">{t.matchResult.candidateResume}:</span>
              {match.resumeFilename}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-4" aria-hidden="true" />
              <time dateTime={match.createdAt}>{new Date(match.createdAt).toLocaleDateString()}</time>
            </span>
          </span>
        }
        actions={
          <>
            <Button variant="secondary" leftIcon={<Printer className="size-4" aria-hidden="true" />} onClick={() => window.print()}>
              {t.matchResult.printReport}
            </Button>
            <Button
              variant="secondary"
              className="text-danger-700 hover:border-danger-600/40 hover:bg-danger-50"
              leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
              onClick={() => setIsDeleteModalOpen(true)}
            >
              {t.common.delete}
            </Button>
            <Button leftIcon={<Sparkles className="size-4" aria-hidden="true" />} onClick={() => setMatchDialog((m) => ({ open: true, nonce: m.nonce + 1 }))}>
              {t.matchResult.newMatch}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col">
          <CardHeader title={t.matchResult.overallCompatibility} />
          <CardBody className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <ScoreCircle score={match.score} size={150} strokeWidth={11} />
            <p className="max-w-60 text-sm text-muted">{t.matchResult.compositeScoreDesc}</p>
            {match.scoreWithClaims != null && (
              <div className="w-full rounded-control border border-info-700/20 bg-info-50 px-3 py-2.5 text-left">
                <p className="text-xs font-semibold text-info-700">{t.whatIf.scoreWithClaims}</p>
                <p className="text-lg font-extrabold text-info-700">
                  <AnimatedNumber value={match.scoreWithClaims} /> / 100
                </p>
                <p className="text-xs text-info-700">{t.whatIf.scoreWithClaimsHint}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title={t.matchResult.scoringBreakdown}
            actions={<Badge tone="neutral">{t.matchResult.deterministicWeights}</Badge>}
          />
          <CardBody>
            <ScoreBreakdownBars breakdown={match.breakdown} weightsUsed={match.weightsUsed} />
          </CardBody>
        </Card>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="skill-matrix-title">
        <div className="flex flex-col gap-0.5">
          <h2 id="skill-matrix-title" className="text-base font-bold text-ink">
            {t.matchResult.skillMatrixTitle}
          </h2>
          <p className="text-sm text-muted">{t.matchResult.skillMatrixDesc}</p>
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
      </section>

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

      {/* N2: AI viết lại dòng CV cho JD này, chỉ chủ CV (backend vẫn kiểm tra quyền) */}
      {canClaim && <CvRewriteCard matchId={match.id} />}

      <NewMatchDialog
        key={matchDialog.nonce}
        open={matchDialog.open}
        initialResumeId={match.resumeId}
        onClose={() => setMatchDialog((m) => ({ ...m, open: false }))}
      />

      <JobDescriptionModal isOpen={viewJd} onClose={() => setViewJd(false)} jdId={match.jdId} />

      <ConfirmDialog
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title={t.matchHistory.deleteMatchTitle}
        message={`${t.matchHistory.deleteMatchMessage} (${match.jdTitle})`}
        confirmLabel={t.matchHistory.deleteMatchConfirm}
        danger
        loading={isDeleting}
      />
    </div>
  );
};

export default MatchResultPage;
