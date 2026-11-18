import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Loader2 } from 'lucide-react';
import { matchingService } from '../../services';
import type { MatchResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { ScoreCircle } from './ScoreCircle';
import { ScoreBreakdownBars } from './ScoreBreakdownBars';
import { SkillsComparisonColumns } from './SkillsComparisonColumns';

export interface FitReportCardProps {
  /** Kết quả match đã có sẵn (ví dụ ứng viên vừa bấm "Xem Fit Report") */
  match?: MatchResponse | null;
  /** Hoặc id của match để tự tải (ví dụ recruiter mở từ danh sách ứng viên) */
  matchId?: number;
}

/**
 * Fit Report (N8, G23): điểm, breakdown 4 thành phần, skill khớp / một phần / thiếu kèm bằng chứng từ CV.
 * Ứng viên và nhà tuyển dụng thấy cùng một báo cáo, tính từ cùng một kết quả match.
 */
export const FitReportCard: React.FC<FitReportCardProps> = ({ match, matchId }) => {
  const { t } = useLanguageStore();
  const [loaded, setLoaded] = useState<MatchResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (match || matchId == null) return;
    let cancelled = false;
    matchingService
      .getMatchById(matchId)
      .then((data) => !cancelled && setLoaded(data))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [match, matchId]);

  const data = match ?? loaded;

  if (!data) {
    return failed ? (
      <p role="alert" className="text-sm text-danger-700">{t.fitReport.failed}</p>
    ) : (
      <div role="status" className="flex items-center gap-2 py-3 text-sm text-muted">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {t.fitReport.loading}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-brand-50 p-4">
      <div className="flex items-start gap-2">
        <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden="true" />
        <div>
          <h4 className="text-sm font-bold text-ink">{t.fitReport.title}</h4>
          <p className="text-xs text-muted">{t.fitReport.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div className="flex flex-col items-center gap-1">
          <ScoreCircle score={data.score} size={96} strokeWidth={8} />
          {data.scoreWithClaims != null && (
            <span className="text-center text-xs font-semibold text-info-700">
              {data.scoreWithClaims}/100 {t.fitReport.withClaims}
            </span>
          )}
        </div>
        <div className="sm:col-span-2">
          <ScoreBreakdownBars breakdown={data.breakdown} weightsUsed={data.weightsUsed} />
        </div>
      </div>

      <SkillsComparisonColumns
        matchedSkills={data.matchedSkills || []}
        partialSkills={data.partialSkills || []}
        missingSkills={data.missingSkills || []}
        claimedSkills={data.claimedSkills || []}
        skillEvidence={data.skillEvidence}
      />
    </div>
  );
};

export default FitReportCard;
