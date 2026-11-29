import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { jdService } from '../../services';
import { useLanguageStore } from '../../store';
import { Button, Card } from '../../ui';

const LINK_KEY = ['cvLinkRequests'];

/**
 * N19: "Nhà tuyển dụng X có CV mang email của bạn, đây có phải bạn?". Đồng ý thì hồ sơ gắn vào tài khoản
 * (thấy trong danh sách đơn bên dưới, nhận thông báo, tự trả lời offer). Không có yêu cầu thì không hiện gì.
 */
export const CvLinkRequestsCard: React.FC = () => {
  const { t, lang } = useLanguageStore();
  const tl = t.cvLink;
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: LINK_KEY, queryFn: () => jdService.getLinkRequests() });
  const [busyId, setBusyId] = useState<number | null>(null);
  const requests = query.data ?? [];
  if (requests.length === 0) return null;

  const respond = async (id: number, accept: boolean) => {
    setBusyId(id);
    try {
      await jdService.respondLinkRequest(id, accept);
      queryClient.invalidateQueries({ queryKey: LINK_KEY });
      queryClient.invalidateQueries({ queryKey: ['applications', 'me'] });
      toast.success(accept ? tl.accepted : tl.declined);
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || tl.failed);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="flex flex-col gap-3 border-brand-300 p-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-ink">
        <UserCheck className="size-4 text-brand-700" aria-hidden="true" />
        {tl.title}
      </h2>
      <p className="text-sm text-muted">{tl.lead}</p>
      <ul className="flex flex-col gap-2">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-control border border-line p-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-ink">
                {tl.question.replace('{company}', r.company || tl.anEmployer).replace('{title}', r.jdTitle)}
              </p>
              <p className="text-xs text-muted">
                {r.resumeFilename && `${r.resumeFilename} · `}
                {new Date(r.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" loading={busyId === r.id} onClick={() => respond(r.id, true)}>
                {tl.yes}
              </Button>
              <Button size="sm" variant="secondary" disabled={busyId === r.id} onClick={() => respond(r.id, false)}>
                {tl.no}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default CvLinkRequestsCard;
