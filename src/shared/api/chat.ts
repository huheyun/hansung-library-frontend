import { apiClient } from './client';
import type { ChatHistoryItem, ChatResponse } from './types';

/** 챗봇 대화 (POST /api/chat) */
export async function sendChat(
  message: string,
  history: ChatHistoryItem[] = [],
): Promise<ChatResponse> {
  const { data } = await apiClient.post<ChatResponse>('/api/chat', { message, history });
  return data;
}
