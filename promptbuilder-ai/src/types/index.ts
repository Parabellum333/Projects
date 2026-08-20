export interface PromptHistoryItem {
  id: string;
  title: string;
  originalIdea: string;
  generatedPrompt: string;
  selectedAgent: string;
  taskType: string;
  createdAt: string;
  lastModified: string;
}

export interface AppSettings {
  ollamaUrl: string;
  defaultModel: string;
  defaultLanguage: string;
  defaultAgent: string;
  theme: 'dark' | 'light';
  temperature: number;
  maxTimeout: number;
}

export interface TaskType {
  id: string;
  name: string;
  description: string;
}

export interface AIAgent {
  id: string;
  name: string;
  description: string;
}

export interface OllamaModel {
  name: string;
  size: number;
  modified_at: string;
}

export interface OllamaStatus {
  available: boolean;
  models: OllamaModel[];
  error?: string;
}

export interface GeneratePromptRequest {
  idea: string;
  taskType: string;
  targetAgent: string;
  technologies: string;
  detailLevel: 'basic' | 'standard' | 'detailed';
  language: string;
  requirements: string;
  constraints: string;
}

export interface GeneratePromptResponse {
  prompt: string;
  assumptions: string[];
  questions: string[];
  wordCount: number;
}

export interface FormData {
  idea: string;
  taskType: string;
  targetAgent: string;
  technologies: string;
  detailLevel: 'basic' | 'standard' | 'detailed';
  language: string;
  requirements: string;
  constraints: string;
}
