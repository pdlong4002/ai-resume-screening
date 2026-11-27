import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { matchingService, pipelineService, screeningService } from '../../services';
import { useLanguageStore } from '../../store';
import { Button, Card, CardBody, CardHeader, Select, Skeleton } from '../../ui';
import { RecommendationList } from '../Match/RecommendationList';
import { ResumePdfPreviewModal } from '../Resume';
import { pipelineKey } from './pipelineUtils';

const NEW_BATCH = 'new';

/** Ngày hôm nay để đặt tên đợt lọc mới (gọi trong hàm xử lý sự kiện). */
const todayLabel = (lang: string) => new Date().toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US');

/**
 * N26 + N31: ứng viên hợp với tin nhất (Kho của recruiter + CV công khai). Hành động chính là "Đưa vào lọc hồ sơ"
 * (AI chấm đầy đủ, chưa báo ứng viên); vẫn giữ "Mời ứng tuyển / Đưa vào tuyển dụng" ngay cho người rõ ràng phù hợp.
 */
export const CandidateRecommendationsCard: React.FC<{ jdId: number }> = ({ jdId }) => {
  const { t, lang } = useLanguageStore();
  const tr = t.recommendations;
  const ts = t.suggestToScreening;
  const queryClient = useQueryClient();
  const recs = useQuery({ queryKey: ['recommendations', 'candidates', jdId], queryFn: () => matchingService.recommendCandidates(jdId) });
  const batches = useQuery({
    queryKey: ['screenings', 'mine', 'forJob', jdId],
    queryFn: async () => (await screeningService.getMyScreenings(1, 100)).items.filter((s) => s.jdId === jdId),
  });
  const [target, setTarget] = useState<string | null>(null);
  const targetValue = target ?? (batches.data?.[0] ? String(batches.data[0].id) : NEW_BATCH);
  const [busy, setBusy] = useState<string | null>(null);
  const [onBoard, setOnBoard] = useState<Set<number>>(new Set());
  const [inScreening, setInScreening] = useState<Map<number, number>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ id: number; name: string } | null>(null);

  const addToBoard = async (resumeId: number) => {
    setBusy(`board-${resumeId}`);
    setError(null);
    try {
      await pipelineService.addFromTalentPool(jdId, [resumeId]);
      setOnBoard((s) => new Set(s).add(resumeId));
      queryClient.invalidateQueries({ queryKey: pipelineKey(jdId) });
    } catch {
      setError(tr.error);
    } finally {
      setBusy(null);
    }
  };

  const addToScreening = async (resumeId: number) => {
    setBusy(`screen-${resumeId}`);
    setError(null);
    try {
      let screeningId = Number(targetValue);
      if (targetValue === NEW_BATCH) {
        const date = todayLabel(lang);
        const created = await screeningService.createScreening({ name: ts.newBatchName.replace('{date}', date), jdId });
        screeningId = created.id;
        setTarget(String(created.id));
        queryClient.invalidateQueries({ queryKey: ['screenings', 'mine', 'forJob', jdId] });
      }
      await screeningService.importResumes(screeningId, [resumeId]);
      setInScreening((m) => new Map(m).set(resumeId, screeningId));
    } catch {
      setError(ts.error);
    } finally {
      setBusy(null);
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
        actions={
          <Select
            label={ts.target}
            value={targetValue}
            onChange={(e) => setTarget(e.target.value)}
            options={[
              ...(batches.data ?? []).map((s) => ({ value: String(s.id), label: s.name })),
              { value: NEW_BATCH, label: ts.newBatch },
            ]}
          />
        }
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
              action={(item) => {
                const screeningId = inScreening.get(item.id);
                return (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setViewing({ id: item.id, name: item.title })}>
                      {t.pipelineCard.viewCv}
                    </Button>
                    {screeningId ? (
                      <Link to={`/screenings/${screeningId}`} className="inline-flex items-center px-2 text-sm font-semibold text-brand-700 hover:underline">
                        {ts.open}
                      </Link>
                    ) : (
                      <Button size="sm" loading={busy === `screen-${item.id}`} onClick={() => addToScreening(item.id)}>
                        {ts.add}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busy === `board-${item.id}`}
                      disabled={onBoard.has(item.id)}
                      onClick={() => addToBoard(item.id)}
                    >
                      {onBoard.has(item.id)
                        ? item.openProfile ? t.openToRecruiters.invited : tr.added
                        : item.openProfile ? t.openToRecruiters.invite : tr.addToBoard}
                    </Button>
                  </div>
                );
              }}
            />
            {error && <p className="text-sm text-danger-600">{error}</p>}
            <p className="text-xs text-muted">{ts.note}</p>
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
