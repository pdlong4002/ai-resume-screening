import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { matchingService, pipelineService } from '../../services';
import { useLanguageStore } from '../../store';
import { Button, Card, CardBody, CardHeader, Skeleton } from '../../ui';
import { RecommendationList } from '../Match/RecommendationList';
import { ResumePdfPreviewModal } from '../Resume';
import { pipelineKey } from './pipelineUtils';

/** N26 (G131): ứng viên trong Kho hợp với tin nhất, chưa có trong bảng; thêm vào bảng bằng API có sẵn (từ Kho). */
export const CandidateRecommendationsCard: React.FC<{ jdId: number }> = ({ jdId }) => {
  const { t } = useLanguageStore();
  const tr = t.recommendations;
  const queryClient = useQueryClient();
  const recsKey = ['recommendations', 'candidates', jdId];
  const recs = useQuery({ queryKey: recsKey, queryFn: () => matchingService.recommendCandidates(jdId) });
  const [busyId, setBusyId] = useState<number | null>(null);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [error, setError] = useState(false);
  const [viewing, setViewing] = useState<{ id: number; name: string } | null>(null);

  const add = async (resumeId: number) => {
    setBusyId(resumeId);
    setError(false);
    try {
      await pipelineService.addFromTalentPool(jdId, [resumeId]);
      setAdded((s) => new Set(s).add(resumeId));
      queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
    } catch {
      setError(true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <UserPlus className="size-4 text-brand-700" aria-hidden="true" />
            {tr.candidatesTitle}
          </span>
        }
        description={tr.candidatesDescription}
      />
      <CardBody className="flex flex-col gap-2">
        {recs.isPending ? (
          <div role="status" aria-label={tr.loading}>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : recs.isError ? (
          <p className="text-sm text-danger-600">{tr.error}</p>
        ) : (recs.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">{tr.empty}</p>
        ) : (
          <>
            <RecommendationList
              items={recs.data ?? []}
              action={(item) => (
                <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setViewing({ id: item.id, name: item.title })}>
                  {t.pipelineCard.viewCv}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busyId === item.id}
                  disabled={added.has(item.id)}
                  onClick={() => add(item.id)}
                >
                  {added.has(item.id)
                    ? item.openProfile ? t.openToRecruiters.invited : tr.added
                    : item.openProfile ? t.openToRecruiters.invite : tr.addToBoard}
                </Button>
                </div>
              )}
            />
            {error && <p className="text-sm text-danger-600">{tr.error}</p>}
            <p className="text-xs text-muted">{tr.note}</p>
          </>
        )}
      </CardBody>
      {viewing && (
        <ResumePdfPreviewModal isOpen resumeId={viewing.id} candidateName={viewing.name} onClose={() => setViewing(null)} />
      )}
    </Card>
  );
};

export default CandidateRecommendationsCard;
