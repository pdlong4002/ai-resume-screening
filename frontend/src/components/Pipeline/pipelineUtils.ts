import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { pipelineService } from '../../services';
import type { JobApplicationResponse, JobApplicationStatus, PipelineBoardResponse, RejectionReason } from '../../types';

/** F24: các cột đang chạy trên bảng; Đã tuyển và Đã loại là mục thu gọn bên dưới. */
export const BOARD_STAGES: JobApplicationStatus[] = ['APPLIED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFER'];

/** Mọi bước recruiter chọn được trong "Chuyển sang…" (kể cả REJECTED). */
export const MOVE_TARGETS: JobApplicationStatus[] = [...BOARD_STAGES, 'HIRED', 'REJECTED'];

export const REJECTION_REASONS: RejectionReason[] = ['NOT_FIT', 'CANDIDATE_DECLINED', 'WITHDRAWN', 'CANCELLED_AFTER_HIRE', 'JOB_CLOSED', 'OTHER'];

export const STALE_DAYS = 7;

export const pipelineKey = (jdId: number) => ['pipeline', jdId] as const;
export const historyKey = (applicationId: number) => ['pipeline', 'history', applicationId] as const;

/** Số ngày (làm tròn xuống) kể từ lúc vào bước hiện tại. */
export function daysInStage(card: JobApplicationResponse, now = Date.now()): number {
  const since = card.stageChangedAt ?? card.createdAt;
  return Math.max(0, Math.floor((now - new Date(since).getTime()) / 86_400_000));
}

/** F23: thẻ đang Đã loại, có tài khoản, offer gần nhất đã nhận: được đưa lại Đã tuyển (sửa loại nhầm). */
export function canRestoreHire(card: JobApplicationResponse): boolean {
  return card.status === 'REJECTED' && card.offer?.status === 'ACCEPTED';
}

/** Đã tuyển là bước muốn tới nhưng bị khóa (ứng viên có tài khoản chưa nhận offer). */
export function hiredLockedFor(card: JobApplicationResponse): boolean {
  return card.status !== 'HIRED' && card.candidateId != null && !canRestoreHire(card);
}

/**
 * Thẻ có được chuyển sang bước này không (khớp luật backend):
 * - Kéo vào đúng cột đang đứng không tính.
 * - Đã tuyển chỉ chuyển được sang Đã loại (F23).
 * - Thẻ có tài khoản ứng viên chỉ thành Đã tuyển khi họ nhận offer, hoặc được đưa lại sau khi loại nhầm.
 */
export function canMoveTo(card: JobApplicationResponse, target: JobApplicationStatus): boolean {
  if (card.status === target) return false;
  if (card.status === 'HIRED') return target === 'REJECTED';
  if (target === 'HIRED') return !hiredLockedFor(card);
  return true;
}

export function allCards(board: PipelineBoardResponse | undefined): JobApplicationResponse[] {
  return board ? board.columns.flatMap((c) => c.cards) : [];
}

/** Bảng mới sau khi chuyển một thẻ (cập nhật lạc quan trước khi server trả lời). */
function moveInBoard(board: PipelineBoardResponse, applicationId: number, target: JobApplicationStatus): PipelineBoardResponse {
  const card = allCards(board).find((c) => c.id === applicationId);
  if (!card) return board;
  const moved: JobApplicationResponse = { ...card, status: target, stageChangedAt: new Date().toISOString() };
  return {
    ...board,
    columns: board.columns.map((col) => {
      const cards = col.cards.filter((c) => c.id !== applicationId);
      if (col.status === target) cards.push(moved);
      return { ...col, cards, count: cards.length };
    }),
  };
}

/**
 * Chuyển bước một thẻ: cập nhật lạc quan, lỗi thì trả bảng về như cũ rồi ném lỗi để nơi gọi tự báo
 * (bảng: toast; ngăn kéo đang mở: báo tại chỗ). Xong thì làm mới bảng, lịch sử và danh sách ứng viên của tin.
 */
export function usePipelineMove(jdId: number) {
  const queryClient = useQueryClient();
  return useCallback(
    async (applicationId: number, target: JobApplicationStatus, reason?: RejectionReason, message?: string) => {
      const key = pipelineKey(jdId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<PipelineBoardResponse>(key);
      if (previous) queryClient.setQueryData(key, moveInBoard(previous, applicationId, target));
      try {
        await pipelineService.moveStage(applicationId, target, reason, message);
      } catch (err) {
        if (previous) queryClient.setQueryData(key, previous);
        throw err;
      } finally {
        queryClient.invalidateQueries({ queryKey: key });
        queryClient.invalidateQueries({ queryKey: historyKey(applicationId) });
        queryClient.invalidateQueries({ queryKey: ['applications', 'jd', jdId] });
      }
    },
    [jdId, queryClient],
  );
}


/** Có offer đang chờ trả lời (chưa quá hạn). */
export function hasPendingOffer(card: JobApplicationResponse): boolean {
  return card.offer?.status === 'SENT' && !card.offer.expired;
}

/**
 * F24: chuyển ứng viên có tài khoản sang Offer = gửi offer: mở form thay vì chỉ đổi cột.
 * (CV không có tài khoản thì vẫn đổi cột thẳng; recruiter tự ghi nhận.)
 */
export function wantsOfferForm(card: JobApplicationResponse, target: JobApplicationStatus): boolean {
  return target === 'OFFER' && card.candidateId != null && !hasPendingOffer(card);
}

/** F24: thẻ ở cột Offer nhưng chưa gửi offer nào đang chờ / đã nhận. */
export function offerMissing(card: JobApplicationResponse): boolean {
  return card.status === 'OFFER' && !hasPendingOffer(card) && card.offer?.status !== 'ACCEPTED';
}

export const MESSAGE_TEMPLATES_KEY = ['messageTemplates'];

/** N38: thay chỗ điền; giá trị trống thì giữ nguyên chỗ điền để người gửi tự sửa. */
export function fillTemplate(body: string, vars: Record<'ten' | 'vi_tri' | 'cong_ty', string | null | undefined>) {
  return body.replace(/\{(ten|vi_tri|cong_ty)\}/g, (all, key: keyof typeof vars) => vars[key]?.trim() || all);
}
