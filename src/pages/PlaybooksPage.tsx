import { useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ExternalLink, Gamepad2 } from 'lucide-react';
import { PLAYBOOKS, PLAYBOOK_DOMAINS, getPlaybookProgress } from '../data/playbooksMeta';
import { useTheme } from '../context/ThemeContext';
import { useCloudProgressVersion } from '../utils/cloudSync';

export function PlaybooksPage() {
  const { playbookId } = useParams<{ playbookId?: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  useCloudProgressVersion();

  const activePb = playbookId ? PLAYBOOKS.find((p) => p.id === playbookId) : undefined;

  function syncIframeTheme() {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (doc?.documentElement) {
        doc.documentElement.setAttribute('data-theme', theme);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    syncIframeTheme();
  }, [theme, playbookId]);

  if (activePb) {
    const src = `/playbooks/${activePb.id}.html`;
    return (
      <div className="max-w-7xl mx-auto flex flex-col h-[calc(100vh-6.5rem)] gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              to="/playbooks"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-500/60 text-xs font-semibold transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Todos los playbooks
            </Link>
            <select
              value={activePb.id}
              onChange={(e) => navigate(`/playbooks/${e.target.value}`)}
              aria-label="Cambiar playbook"
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium outline-none focus:border-violet-500"
            >
              {PLAYBOOKS.map((p) => (
                <option key={p.id} value={p.id}>
                  Módulo {p.moduleNum} · {p.title}
                </option>
              ))}
            </select>
          </div>

          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-500/60 text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Abrir en pestaña nueva
          </a>
        </div>

        <div className="flex-1 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <iframe
            ref={iframeRef}
            src={src}
            title={`Playbook ${activePb.title}`}
            onLoad={syncIframeTheme}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
          Laboratorios y Calculadoras · ChathurangaVKD
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
          Playbooks Interactivos ({PLAYBOOKS.length})
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
          Lecciones breves, simuladores interactivos, juego de 16 escenarios, quiz estilo examen y hoja de referencia por tema. Tu progreso se guarda automáticamente en el navegador.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { n: '1 · Lee la lección', d: '5 a 15 minutos cada una, una idea clave a la vez.' },
          { n: '2 · Experimenta', d: 'Calculadoras y simuladores muestran por qué una opción es correcta.' },
          { n: '3 · Juego + Quiz', d: '16 escenarios rápidos y 12–20 preguntas estilo SAA-C03.' },
          { n: '4 · Hoja de referencia', d: 'Pares palabra clave → respuesta para repasar antes del examen.' },
        ].map((step) => (
          <div
            key={step.n}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 text-xs"
          >
            <div className="font-bold text-sm text-slate-900 dark:text-white">{step.n}</div>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{step.d}</p>
          </div>
        ))}
      </div>

      <div className="space-y-8">
        {PLAYBOOK_DOMAINS.map((group) => {
          const list = PLAYBOOKS.filter((p) => p.domain === group.id);
          return (
            <section key={group.id} className="space-y-3">
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-violet-500" />
                <span>{group.title}</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((pb) => {
                  const prog = getPlaybookProgress(pb);
                  const pct = Math.min(100, Math.round((prog.seenCount / pb.lessonsCount) * 100));
                  const quizPct = prog.quizAnswered
                    ? Math.round((prog.quizCorrect / prog.quizAnswered) * 100)
                    : null;
                  return (
                    <Link
                      key={pb.id}
                      to={`/playbooks/${pb.id}`}
                      className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-violet-500/60 transition-all flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {pb.title}
                        </h3>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
                          Mód. {pb.moduleNum}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex-1">
                        {pb.description}
                      </p>
                      <div className="space-y-1.5 pt-1">
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 100 ? 'bg-emerald-500' : 'bg-violet-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          <span>
                            {prog.seenCount}/{pb.lessonsCount} lecciones
                          </span>
                          <span
                            className={
                              quizPct === null
                                ? ''
                                : quizPct >= 80
                                ? 'text-emerald-500 font-semibold'
                                : quizPct >= 65
                                ? 'text-amber-500 font-semibold'
                                : 'text-rose-500 font-semibold'
                            }
                          >
                            {prog.quizAnswered
                              ? `Quiz ${prog.quizCorrect}/${prog.quizAnswered}`
                              : `Quiz (${pb.quizCount} preg.)`}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
