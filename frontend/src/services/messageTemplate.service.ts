import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '../constants';
import type { ApiResponse, MessageTemplate } from '../types';

type TemplateInput = Omit<MessageTemplate, 'id'>;

/** N38: /api/message-templates (recruiter). */
export const messageTemplateService = {
  list: async (): Promise<MessageTemplate[]> => {
    const response = await apiClient.get<ApiResponse<MessageTemplate[]>>(API_ENDPOINTS.JDS.MESSAGE_TEMPLATES);
    return response.data.result || [];
  },
  create: async (input: TemplateInput): Promise<MessageTemplate> => {
    const response = await apiClient.post<ApiResponse<MessageTemplate>>(API_ENDPOINTS.JDS.MESSAGE_TEMPLATES, input);
    return response.data.result;
  },
  update: async (id: number, input: TemplateInput): Promise<MessageTemplate> => {
    const response = await apiClient.put<ApiResponse<MessageTemplate>>(`${API_ENDPOINTS.JDS.MESSAGE_TEMPLATES}/${id}`, input);
    return response.data.result;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`${API_ENDPOINTS.JDS.MESSAGE_TEMPLATES}/${id}`);
  },
};
