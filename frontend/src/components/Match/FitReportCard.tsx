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
      <p className="text-xs text-rose-600">{t.fitReport.failed}</p>
    ) : (
      <div className="flex items-center gap-2 text-xs text-slate-500 py-3">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t.fitReport.loading}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-4 space-y-4">
      <div className="flex items-start gap-2">
        <ClipboardCheck className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
        <div>
          <h4 className="text-xs font-bold text-slate-900">{t.fitReport.title}</h4>
          <p className="text-[11px] text-slate-500">{t.fitReport.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div className="flex flex-col items-center gap-1">
          <ScoreCircle score={data.score} size={96} strokeWidth={8} />
          {data.scoreWithClaims != null && (
            <span className="text-[11px] text-sky-700 font-semibold text-center">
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
