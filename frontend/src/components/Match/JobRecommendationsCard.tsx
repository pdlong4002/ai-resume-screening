import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { matchingService, resumeService } from '../../services';
import { useLanguageStore } from '../../store';
import { Button, Card, CardBody, CardHeader, Select, Skeleton } from '../../ui';
import { RecommendationList } from './RecommendationList';

/** N26 (G131): "Việc làm phù hợp với CV" ở trang Việc làm (ứng viên). Engine chấm, không gọi AI. */
export const JobRecommendationsCard: React.FC<{ onView: (jdId: number) => void }> = ({ onView }) => {
  const tr = useLanguageStore().t.recommendations;
  const resumesQuery = useQuery({ queryKey: ['resumes', 'me'], queryFn: () => resumeService.getMyResumes() });
  const ready = (resumesQuery.data ?? []).filter((r) => r.status === 'READY');
  const [picked, setPicked] = useState<number | null>(null);
  const resumeId = picked ?? ready[0]?.id ?? null;
  const recs = useQuery({
    queryKey: ['recommendations', 'jobs', resumeId],
    queryFn: () => matchingService.recommendJobs(resumeId as number),
    enabled: resumeId != null,
  });

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-700" aria-hidden="true" />
            {tr.jobsTitle}
          </span>
        }
        description={tr.jobsDescription}
        actions={
          ready.length > 1 ? (
            <Select
              label={tr.pickCv}
              value={String(resumeId)}
              onChange={(e) => setPicked(Number(e.target.value))}
              options={ready.map((r) => ({ value: String(r.id), label: r.originalFilename }))}
            />
          ) : undefined
        }
      />
      <CardBody className="flex flex-col gap-2">
        {resumesQuery.isPending || (resumeId != null && recs.isPending) ? (
          <div role="status" aria-label={tr.loading}>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : resumeId == null ? (
          <p className="text-sm text-muted">{tr.noReadyCv}</p>
        ) : recs.isError ? (
          <p className="text-sm text-danger-600">{tr.error}</p>
        ) : (recs.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">{tr.empty}</p>
        ) : (
          <>
            <RecommendationList
              items={recs.data ?? []}
              action={(item) => (
                <Button size="sm" variant="ghost" onClick={() => onView(item.id)}>
                  {tr.view}
                </Button>
              )}
            />
            <p className="text-xs text-muted">{tr.note}</p>
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default JobRecommendationsCard;
