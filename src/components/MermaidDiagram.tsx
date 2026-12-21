import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, Code2, AlertTriangle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

let lastTheme: string | null = null;

function ensureMermaidInit(theme: 'light' | 'dark') {
  if (lastTheme === theme) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: theme === 'dark' ? 'dark' : 'default',
    fontFamily: 'Inter, system-ui, sans-serif',
    flowchart: { useMaxWidth: true, htmlLabels: true },
    sequence: { useMaxWidth: true },
  });
  lastTheme = theme;
}

export function MermaidDiagram({ chart }: { chart: string }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const rawId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      try {
        ensureMermaidInit(theme);
        const renderId = `mmd_${rawId}_${theme}_${Math.random().toString(36).slice(2, 7)}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, chart.trim());
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t.diagrams.mermaid.renderError);
          setSvg('');
        }
      }
    }

    renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, theme, rawId, t.diagrams.mermaid.renderError]);

  return (
    <div className="my-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono font-medium uppercase tracking-wider text-[11px]">
          {t.diagrams.mermaid.header}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCode((s) => !s)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title={showCode ? t.diagrams.mermaid.viewDiagram : t.diagrams.mermaid.viewCode}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showCode ? t.diagrams.mermaid.diagramBtn : t.diagrams.mermaid.codeBtn}</span>
          </button>
          {svg && !showCode && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title={t.diagrams.mermaid.expandTitle}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{t.diagrams.mermaid.expandBtn}</span>
            </button>
          )}
        </div>
      </div>

      {showCode ? (
        <pre className="!m-0 !rounded-none !border-0 text-xs overflow-x-auto p-4 bg-slate-950 text-slate-100">
          <code>{chart}</code>
        </pre>
      ) : error ? (
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t.diagrams.mermaid.fallbackNotice}</span>
          </div>
          <pre className="!m-0 text-xs overflow-x-auto p-3 rounded-lg bg-slate-950 text-slate-200">
            <code>{chart}</code>
          </pre>
        </div>
      ) : svg ? (
        <div
          className="p-4 overflow-x-auto flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
          {t.diagrams.mermaid.rendering}
        </div>
      )}

      {expanded && svg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setExpanded(false)}
        >
          <div
            className="relative w-full max-w-6xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {t.diagrams.mermaid.expandedTitle}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                aria-label={t.diagrams.mermaid.closeAria}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="p-6 overflow-auto flex-1 flex items-center justify-center [&>svg]:w-full [&>svg]:max-w-none [&>svg]:min-w-[600px] [&>svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
