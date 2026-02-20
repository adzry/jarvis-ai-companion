// JARVIS AI Companion — Global Type Definitions

export type Plan = 'FREE' | 'PRO' | 'ENTERPRISE';
export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM';
export type MemoryCategory = 'WORK' | 'PERSONAL' | 'VOICE' | 'TECHNICAL' | 'GENERAL';
export type LLMModel = 'CLAUDE_SONNET_46' | 'GPT_4O' | 'OLLAMA_LOCAL';

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  plan: Plan;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  model: LLMModel;
  createdAt: Date;
  updatedAt: Date;
  _count?: { messages: number };
}

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  tokens: number;
  ragChunks: number;
  latencyMs: number;
  model?: string | null;
  createdAt: Date;
}

export interface Memory {
  id: string;
  userId: string;
  content: string;
  tags: string[];
  category: MemoryCategory;
  similarityScore: number;
  source: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSettings {
  userId: string;
  activeModel: LLMModel;
  voiceEnabled: boolean;
  voiceId: string;
  theme: string;
  curiosity: number;
  empathy: number;
  proactivity: number;
  directness: number;
  systemPrompt: string | null;
}

export interface ApiUsage {
  date: Date;
  tokens: number;
  cost: number;
  requests: number;
  model: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  nextCursor?: string;
}

// Chat types
export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  tokens?: number;
  ragChunks?: number;
  latencyMs?: number;
  createdAt: Date;
  isStreaming?: boolean;
}

export interface SendMessagePayload {
  content: string;
  conversationId?: string;
  model?: LLMModel;
}

// Memory search
export interface MemorySearchResult {
  memory: Memory;
  score: number;
}

// Model display info
export const MODEL_INFO: Record<LLMModel, { name: string; provider: string; ctx: string; icon: string }> = {
  CLAUDE_SONNET_46: { name: 'Claude Sonnet 4.6', provider: 'Anthropic', ctx: '200K ctx', icon: 'C' },
  GPT_4O: { name: 'GPT-4o', provider: 'OpenAI', ctx: '128K ctx', icon: 'G' },
  OLLAMA_LOCAL: { name: 'Llama 3.2', provider: 'Local · Ollama', ctx: 'Private', icon: 'L' },
};
