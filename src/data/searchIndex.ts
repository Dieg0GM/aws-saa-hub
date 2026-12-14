import { GUIDES } from './guidesIndex';
import { QUESTIONS } from './questions';
import { PLAYBOOKS } from './playbooksMeta';
import { DIAGRAM_MODULES } from './diagramsIndex';
import type { SearchItemKind, SearchResult } from '../types';

export function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```mermaid[\s\S]*?```/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface IndexedEntry {
  id: string;
  kind: SearchItemKind;
  title: string;
  subtitle: string;
  href: string;
  titleNorm: string;
  bodyRaw: string;
  bodyNorm: string;
  questionId?: string;
}

let cachedIndex: IndexedEntry[] | null = null;

function buildIndex(): IndexedEntry[] {
  if (cachedIndex) return cachedIndex;
  const items: IndexedEntry[] = [];

  for (const g of GUIDES) {
    const clean = stripMarkdown(g.content);
    items.push({
      id: `guide:${g.id}`,
      kind: 'guide',
      title: `${g.number} · ${g.title}`,
      subtitle: `Guía Rápida · ${g.summary}`,
      href: `/guias/${g.id}`,
      titleNorm: normalizeText(`${g.number} ${g.title} ${g.summary}`),
      bodyRaw: clean,
      bodyNorm: normalizeText(clean),
    });
  }

  for (const p of PLAYBOOKS) {
    const body = `${p.description} ${p.keywords.join(' ')}`;
    items.push({
      id: `playbook:${p.id}`,
      kind: 'playbook',
      title: `Playbook: ${p.title}`,
      subtitle: `Módulo ${p.moduleNum} · ${p.lessonsCount} lecciones · ${p.quizCount} preguntas`,
      href: `/playbooks/${p.id}`,
      titleNorm: normalizeText(`${p.title} ${p.keywords.join(' ')}`),
      bodyRaw: body,
      bodyNorm: normalizeText(body),
    });
  }

  for (const d of DIAGRAM_MODULES) {
    const clean = stripMarkdown(d.content);
    items.push({
      id: `diagram:${d.id}`,
      kind: 'diagram',
      title: `Diagramas ${d.number} · ${d.title}`,
      subtitle: `${d.diagramCount} diagramas Mermaid · ${d.description}`,
      href: `/diagramas/${d.id}`,
      titleNorm: normalizeText(`${d.title} ${d.description}`),
      bodyRaw: clean,
      bodyNorm: normalizeText(clean),
    });
  }

  for (const q of QUESTIONS) {
    const optionsText = Object.values(q.options).join(' ');
    const body = `${q.q} ${optionsText} ${q.explanation}`;
    items.push({
      id: `question:${q.id}`,
      kind: 'question',
      title: q.q.length > 110 ? q.q.slice(0, 107) + '…' : q.q,
      subtitle: `Pregunta #${q.id} · ${q.module}`,
      href: `/simulador?q=${encodeURIComponent(q.id)}`,
      titleNorm: normalizeText(`${q.id} ${q.module} ${q.q}`),
      bodyRaw: body,
      bodyNorm: normalizeText(body),
      questionId: q.id,
    });
  }

  cachedIndex = items;
  return items;
}

function makeSnippet(raw: string, norm: string, terms: string[]): string {
  let idx = -1;
  for (const term of terms) {
    const pos = norm.indexOf(term);
    if (pos !== -1 && (idx === -1 || pos < idx)) {
      idx = pos;
    }
  }
  if (idx === -1) {
    return raw.slice(0, 150) + (raw.length > 150 ? '…' : '');
  }
  const start = Math.max(0, idx - 55);
  const end = Math.min(raw.length, idx + 115);
  return (start > 0 ? '…' : '') + raw.slice(start, end).trim() + (end < raw.length ? '…' : '');
}

export function searchAll(
  query: string,
  filter: SearchItemKind | 'all' = 'all',
  limit = 40
): SearchResult[] {
  const qNorm = normalizeText(query.trim());
  if (!qNorm) return [];
  const terms = qNorm.split(/\s+/).filter(Boolean);
  const index = buildIndex();
  const results: SearchResult[] = [];

  for (const entry of index) {
    if (filter !== 'all' && entry.kind !== filter) continue;

    let score = 0;
    let allMatched = true;

    for (const term of terms) {
      const inTitle = entry.titleNorm.includes(term);
      const inBody = entry.bodyNorm.includes(term);
      if (!inTitle && !inBody) {
        allMatched = false;
        break;
      }
      if (inTitle) score += 10;
      if (inBody) score += 2;
    }

    if (!allMatched) continue;

    if (entry.titleNorm.includes(qNorm)) score += 15;
    if (entry.bodyNorm.includes(qNorm)) score += 5;

    // Slight boost for guides & playbooks when searching service names
    if (entry.kind === 'guide') score += 2;
    if (entry.kind === 'playbook') score += 1.5;

    results.push({
      id: entry.id,
      kind: entry.kind,
      title: entry.title,
      subtitle: entry.subtitle,
      snippet: makeSnippet(entry.bodyRaw, entry.bodyNorm, terms),
      href: entry.href,
      score,
      questionId: entry.questionId,
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
