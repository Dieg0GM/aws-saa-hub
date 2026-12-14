import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  BookOpen,
  HelpCircle,
  Gamepad2,
  GitBranch,
  CornerDownLeft,
} from 'lucide-react';
import { searchAll } from '../data/searchIndex';
import type { SearchItemKind } from '../types';

const FILTER_TABS: { id: SearchItemKind | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'guide', label: 'Guías Rápidas' },
  { id: 'question', label: 'Preguntas' },
  { id: 'playbook', label: 'Playbooks' },
  { id: 'diagram', label: 'Diagramas' },
];

const QUICK_SUGGESTIONS = [
  'VPC Peering',
  'S3 Intelligent-Tiering',
  'IAM Roles',
  'Security Groups',
  'Multi-AZ',
  'SQS FIFO',
  'KMS',
  'Transit Gateway',
  'DynamoDB DAX',
  'CloudFront OAC',
];

function KindIcon({ kind }: { kind: SearchItemKind }) {
  switch (kind) {
    case 'guide':
      return <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />;
    case 'question':
      return <HelpCircle className="w-4 h-4 text-sky-500 shrink-0" />;
    case 'playbook':
      return <Gamepad2 className="w-4 h-4 text-violet-500 shrink-0" />;
    case 'diagram':
      return <GitBranch className="w-4 h-4 text-emerald-500 shrink-0" />;
  }
}

function KindBadge({ kind }: { kind: SearchItemKind }) {
  const styles: Record<SearchItemKind, string> = {
    guide: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    question: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    playbook: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    diagram: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  };
  const labels: Record<SearchItemKind, string> = {
    guide: 'Guía',
    question: 'Pregunta',
    playbook: 'Playbook',
    diagram: 'Diagramas',
  };
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${styles[kind]}`}>
      {labels[kind]}
    </span>
  );
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchItemKind | 'all'>('all');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => searchAll(query, filter, 35), [query, filter]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, filter]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (!isInput && e.key === '/' && !open) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  function openResult(href: string) {
    setOpen(false);
    navigate(href);
  }

  function handleModalKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      openResult(results[selectedIdx].href);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2.5 w-full max-w-md px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/90 hover:border-amber-500/60 text-sm text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
        aria-label="Búsqueda global instantánea"
      >
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <span className="truncate flex-1 text-left">
          Buscar servicio AWS, guía, pregunta o diagrama…
        </span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center pt-[8vh] px-3 sm:px-6"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleModalKeyDown}
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-5 h-5 text-amber-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ej: VPC Peering, S3 Intelligent-Tiering, IAM Roles, Multi-AZ…"
                className="flex-1 bg-transparent outline-none text-base text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto bg-slate-50/70 dark:bg-slate-950/40">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Results Area */}
            <div className="overflow-y-auto flex-1 p-2">
              {!query.trim() ? (
                <div className="p-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Búsquedas frecuentes de servicios AWS
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_SUGGESTIONS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-amber-500/60 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                    Filtra al instante entre 38 Guías Rápidas, 298 preguntas del simulador, 14 Playbooks interactivos y 13 módulos de Diagramas.
                  </p>
                </div>
              ) : results.length === 0 ? (
                <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">
                  No se encontraron coincidencias para <strong>&ldquo;{query}&rdquo;</strong>.
                </div>
              ) : (
                <ul className="space-y-1">
                  {results.map((item, idx) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => openResult(item.href)}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-start gap-3 transition-colors cursor-pointer ${
                          idx === selectedIdx
                            ? 'bg-amber-500/10 dark:bg-amber-500/15 ring-1 ring-amber-500/40'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="mt-0.5">
                          <KindIcon kind={item.kind} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                              {item.title}
                            </span>
                            <KindBadge kind={item.kind} />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                            {item.snippet}
                          </p>
                        </div>
                        {idx === selectedIdx && (
                          <CornerDownLeft className="w-4 h-4 text-amber-500 shrink-0 mt-1" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{query.trim() ? `${results.length} resultado(s)` : 'Búsqueda instantánea sin acentos'}</span>
              <div className="hidden sm:flex items-center gap-3">
                <span>↑↓ navegar</span>
                <span>↵ abrir</span>
                <span>ESC cerrar</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
