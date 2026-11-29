import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type {
  AddToPipelineResult,
  ApiResponse,
  CandidateEmail,
  InterviewFeedbackRequest,
  JobApplicationResponse,
  JobApplicationStatus,
  PipelineBoardResponse,
  RecruitmentReport,
  RejectionReason,
  SendOfferRequest,
  ScheduleInterviewRequest,
  StageEventResponse,
} from '../types';

/** N18: pipeline tuyển dụng (bảng theo tin, chuyển bước, ghi chú, lịch sử, offer). */
export const pipelineService = {
  /** GET /api/jds/{id}/pipeline */
  getBoard: async (jdId: number): Promise<PipelineBoardResponse> => {
    const response = await apiClient.get<ApiResponse<PipelineBoardResponse>>(API_ENDPOINTS.JDS.PIPELINE(jdId));
    return response.data.result;
  },

  /** POST /api/jds/{id}/pipeline: thêm từ Kho ứng viên */
  addFromTalentPool: async (jdId: number, resumeIds: number[]): Promise<AddToPipelineResult[]> => {
    const response = await apiClient.post<ApiResponse<AddToPipelineResult[]>>(API_ENDPOINTS.JDS.PIPELINE(jdId), { resumeIds });
    return response.data.result;
  },

  /** PATCH /api/jds/applications/{id}/status */
  moveStage: async (
    applicationId: number,
    status: JobApplicationStatus,
    rejectionReason?: RejectionReason,
    message?: string,
  ): Promise<JobApplicationResponse> => {
    const response = await apiClient.patch<ApiResponse<JobApplicationResponse>>(
      API_ENDPOINTS.JDS.APPLICATION_STATUS(applicationId),
      { status, rejectionReason, message },
    );
    return response.data.result;
  },

  /** N40: GET /api/jds/applications/{id}/emails */
  getEmails: async (applicationId: number): Promise<CandidateEmail[]> => {
    const response = await apiClient.get<ApiResponse<CandidateEmail[]>>(API_ENDPOINTS.JDS.APPLICATION_EMAILS(applicationId));
    return response.data.result || [];
  },

  /** N40: POST /api/jds/applications/{id}/emails */
  sendEmail: async (applicationId: number, email: { to: string; subject: string; body: string }): Promise<CandidateEmail> => {
    const response = await apiClient.post<ApiResponse<CandidateEmail>>(API_ENDPOINTS.JDS.APPLICATION_EMAILS(applicationId), email);
    return response.data.result;
  },

  /** PATCH /api/jds/applications/{id}/recruiter-note */
  updateNote: async (applicationId: number, note: string): Promise<JobApplicationResponse> => {
    const response = await apiClient.patch<ApiResponse<JobApplicationResponse>>(
      API_ENDPOINTS.JDS.APPLICATION_NOTE(applicationId),
      { note },
    );
    return response.data.result;
  },

  /** GET /api/jds/applications/{id}/history */
  getHistory: async (applicationId: number): Promise<StageEventResponse[]> => {
    const response = await apiClient.get<ApiResponse<StageEventResponse[]>>(API_ENDPOINTS.JDS.APPLICATION_HISTORY(applicationId));
    return response.data.result;
  },

  /** POST /api/jds/applications/{id}/offers */
  sendOffer: async (applicationId: number, request: SendOfferRequest): Promise<JobApplicationResponse> => {
    const response = await apiClient.post<ApiResponse<JobApplicationResponse>>(
      API_ENDPOINTS.JDS.APPLICATION_OFFERS(applicationId),
      request,
    );
    return response.data.result;
  },

  /** N25: PUT /api/jds/applications/{id}/interview-feedback */
  saveInterviewFeedback: async (applicationId: number, request: InterviewFeedbackRequest): Promise<JobApplicationResponse> => {
    const response = await apiClient.put<ApiResponse<JobApplicationResponse>>(
      API_ENDPOINTS.JDS.APPLICATION_FEEDBACK(applicationId),
      request,
    );
    return response.data.result;
  },

  /** N24: GET /api/jds/{id}/report */
  getReport: async (jdId: number): Promise<RecruitmentReport> => {
    const response = await apiClient.get<ApiResponse<RecruitmentReport>>(API_ENDPOINTS.JDS.REPORT(jdId));
    return response.data.result;
  },

  /** N20: PUT /api/jds/applications/{id}/interview (đặt / sửa lịch; thẻ tự sang Phỏng vấn) */
  scheduleInterview: async (applicationId: number, request: ScheduleInterviewRequest): Promise<JobApplicationResponse> => {
    const response = await apiClient.put<ApiResponse<JobApplicationResponse>>(
      API_ENDPOINTS.JDS.APPLICATION_INTERVIEW(applicationId),
      request,
    );
    return response.data.result;
  },

  /** POST /api/offers/{id}/withdraw */
  withdrawOffer: async (offerId: number): Promise<JobApplicationResponse> => {
    const response = await apiClient.post<ApiResponse<JobApplicationResponse>>(API_ENDPOINTS.OFFERS.WITHDRAW(offerId));
    return response.data.result;
  },

  /** POST /api/offers/{id}/mark-response: chỉ cho thẻ không có tài khoản ứng viên */
  markOfferResponse: async (offerId: number, accepted: boolean): Promise<JobApplicationResponse> => {
    const response = await apiClient.post<ApiResponse<JobApplicationResponse>>(API_ENDPOINTS.OFFERS.MARK_RESPONSE(offerId), {
      accepted,
    });
    return response.data.result;
  },

  /** Ứng viên trả lời offer của mình. POST /api/offers/{id}/respond */
  respondOffer: async (offerId: number, accepted: boolean, reason?: string): Promise<JobApplicationResponse> => {
    const response = await apiClient.post<ApiResponse<JobApplicationResponse>>(API_ENDPOINTS.OFFERS.RESPOND(offerId), {
      accepted,
      reason,
    });
    return response.data.result;
  },

  /** Ứng viên rút đơn (thành Đã loại, không xóa). POST /api/jds/applications/{id}/withdraw */
  withdrawApplication: async (applicationId: number): Promise<JobApplicationResponse> => {
    const response = await apiClient.post<ApiResponse<JobApplicationResponse>>(API_ENDPOINTS.JDS.APPLICATION_WITHDRAW(applicationId));
    return response.data.result;
  },

  /** POST /api/screenings/{id}/items/to-pipeline */
  moveScreeningItems: async (screeningId: number, itemIds: number[]): Promise<AddToPipelineResult[]> => {
    const response = await apiClient.post<ApiResponse<AddToPipelineResult[]>>(API_ENDPOINTS.SCREENINGS.TO_PIPELINE(screeningId), {
      itemIds,
    });
    return response.data.result;
  },
};
