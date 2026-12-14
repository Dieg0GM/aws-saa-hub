export interface QuestionOther {
  l: string[];
  t: string;
}

export interface Question {
  id: string;
  q: string;
  options: Record<string, string>;
  answer: string[];
  explanation: string;
  module: string;
  multi: boolean;
  why?: string[];
  others?: QuestionOther[];
}

export interface GuideMeta {
  id: string;
  number: string;
  filename: string;
  title: string;
  summary: string;
  category: string;
  categoryIcon: string;
  content: string;
}

export interface DiagramModuleMeta {
  id: string;
  number: string;
  filename: string;
  title: string;
  description: string;
  content: string;
  diagramCount: number;
}

export interface PlaybookMeta {
  id: string;
  title: string;
  moduleNum: string;
  storagePrefix: string;
  lessonsCount: number;
  quizCount: number;
  description: string;
  domain: string;
  keywords: string[];
}

export type SearchItemKind = 'guide' | 'question' | 'playbook' | 'diagram';

export interface SearchResult {
  id: string;
  kind: SearchItemKind;
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  score: number;
  questionId?: string;
}
