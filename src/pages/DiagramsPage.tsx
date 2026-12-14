import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { GitBranch, ChevronLeft, ChevronRight, List } from 'lucide-react';
import { DIAGRAM_MODULES, getDiagramModuleById } from '../data/diagramsIndex';
import { MarkdownRenderer, extractHeadings } from '../components/MarkdownRenderer';

export function DiagramsPage() {
  const { moduleId } = useParams<{ moduleId?: string }>();
  const navigate = useNavigate();

  const activeMod = moduleId ? getDiagramModuleById(moduleId) : undefined;
  const activeIdx = activeMod ? DIAGRAM_MODULES.findIndex((d) => d.id === activeMod.id) : -1;
  const prevMod = activeIdx > 0 ? DIAGRAM_MODULES[activeIdx - 1] : null;
  const nextMod =
    activeIdx >= 0 && activeIdx < DIAGRAM_MODULES.length - 1
      ? DIAGRAM_MODULES[activeIdx + 1]
      : null;

  const headings = useMemo(
    () => (activeMod ? extractHeadings(activeMod.content) : []),
    [activeMod]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [moduleId]);

  if (!activeMod) {
    const total = DIAGRAM_MODULES.reduce((acc, d) => acc + d.diagramCount, 0);
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Arquitectura Visual · ChathurangaVKD
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Diagramas de Arquitectura ({total} diagramas Mermaid)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Los {DIAGRAM_MODULES.length} módulos de diagramas visuales renderizados directamente en Mermaid. Haz clic en cualquier diagrama para ampliarlo o inspeccionar su código fuente.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DIAGRAM_MODULES.map((mod) => (
            <Link
              key={mod.id}
              to={`/diagramas/${mod.id}`}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-emerald-500/60 transition-all flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Módulo {mod.number}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <GitBranch className="w-3.5 h-3.5 text-emerald-500" />
                  {mod.diagramCount}
                </span>
              </div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {mod.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex-1">
                {mod.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-14">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Link
            to="/diagramas"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/60 text-xs font-semibold transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Todos los módulos
          </Link>
          <select
            value={activeMod.id}
            onChange={(e) => navigate(`/diagramas/${e.target.value}`)}
            aria-label="Seleccionar módulo de diagramas"
            className="max-w-[260px] sm:max-w-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium outline-none focus:border-emerald-500"
          >
            {DIAGRAM_MODULES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.number} · {d.title} ({d.diagramCount})
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
          {activeMod.diagramCount} diagramas Mermaid
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_240px] gap-8 items-start">
        <article className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 sm:p-8 shadow-xs">
          <MarkdownRenderer content={activeMod.content} />

          <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {prevMod ? (
              <Link
                to={`/diagramas/${prevMod.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 text-sm font-medium transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-emerald-500" />
                <span>
                  <span className="text-xs text-slate-400 block">Anterior</span>
                  {prevMod.number} · {prevMod.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {nextMod && (
              <Link
                to={`/diagramas/${nextMod.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-sm font-semibold text-emerald-700 dark:text-emerald-300 transition-colors"
              >
                <span className="text-right">
                  <span className="text-xs opacity-75 block">Siguiente</span>
                  {nextMod.number} · {nextMod.title}
                </span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </article>

        {headings.length > 0 && (
          <aside className="hidden xl:block sticky top-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              <List className="w-3.5 h-3.5" />
              Diagramas del módulo
            </div>
            <ul className="space-y-1.5 text-xs">
              {headings.map((h, i) => (
                <li key={`${h.id}-${i}`} className={h.level === 3 ? 'pl-3' : ''}>
                  <a
                    href={`#${h.id}`}
                    className="block py-0.5 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
