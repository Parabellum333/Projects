import type { TaskType, AIAgent } from '../types';

export const TASK_TYPES: TaskType[] = [
  { id: 'build-app', name: 'Construire aplicație', description: 'Creare aplicație completă de la zero' },
  { id: 'add-feature', name: 'Adăugare funcționalitate', description: 'Implementare feature nou' },
  { id: 'fix-bug', name: 'Reparare bug', description: 'Debug și fix probleme' },
  { id: 'audit-code', name: 'Audit cod', description: 'Analiză securitate și calitate' },
  { id: 'refactor', name: 'Refactorizare', description: 'Îmbunătățire structură cod' },
  { id: 'design-ui', name: 'Design UI/UX', description: 'Creare interfață utilizator' },
  { id: 'implementation-plan', name: 'Plan implementare', description: 'Strategie și pași detaliați' },
  { id: 'create-tests', name: 'Creare teste', description: 'Scriere teste automate' },
  { id: 'research', name: 'Cercetare', description: 'Analiză și documentare' }
];

export const AI_AGENTS: AIAgent[] = [
  { id: 'qwen-code', name: 'Qwen Code', description: 'Model specializat în coding' },
  { id: 'codex', name: 'Codex', description: 'Model OpenAI pentru cod' },
  { id: 'claude-code', name: 'Claude Code', description: 'Asistent AI Anthropic' },
  { id: 'chatgpt', name: 'ChatGPT', description: 'Model generalist OpenAI' },
  { id: 'generic', name: 'Generic AI', description: 'Format universal' }
];

export const DETAIL_LEVELS = [
  { id: 'basic', name: 'De bază', description: 'Prompt concis' },
  { id: 'standard', name: 'Standard', description: 'Detalii moderate' },
  { id: 'detailed', name: 'Detaliat', description: 'Specificatii complete' }
] as const;

export const LANGUAGES = [
  'română',
  'english',
  'français',
  'deutsch',
  'español',
  'italiano'
];
