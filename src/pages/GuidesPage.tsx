import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Filter,
  List,
} from 'lucide-react';
import { GUIDES, GUIDE_CATEGORIES, getGuideById } from '../data/guidesIndex';
import { normalizeText } from '../data/searchIndex';
import { MarkdownRenderer, extractHeadings } from '../components/MarkdownRenderer';
import { notifyProgressChanged, useCloudProgressVersion } from '../utils/cloudSync';
import { useLanguage } from '../context/LanguageContext';

const READ_KEY = 'aws-saa-hub-read-guides';

function loadReadSet(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function GuidesPage() {
  const { guideId } = useParams<{ guideId?: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [filterText, setFilterText] = useState('');
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadSet());
  const cloudVersion = useCloudProgressVersion();

  useEffect(() => {
    if (cloudVersion > 0) {
      setReadIds(loadReadSet());
    }
  }, [cloudVersion]);

  const activeGuide = guideId ? getGuideById(guideId) : undefined;
  const activeIdx = activeGuide ? GUIDES.findIndex((g) => g.id === activeGuide.id) : -1;
  const prevGuide = activeIdx > 0 ? GUIDES[activeIdx - 1] : null;
  const nextGuide = activeIdx >= 0 && activeIdx < GUIDES.length - 1 ? GUIDES[activeIdx + 1] : null;

  const headings = useMemo(
    () => (activeGuide ? extractHeadings(activeGuide.content) : []),
    [activeGuide]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [guideId]);

  function toggleRead(id: string) {
    setReadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(READ_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      notifyProgressChanged();
      return next;
    });
  }

  const getGuideTitle = (id: string, fallback: string) => t.guides.meta[id]?.title ?? fallback;
  const getGuideSummary = (id: string, fallback: string) => t.guides.meta[id]?.summary ?? fallback;

  const filteredGuides = useMemo(() => {
    const q = normalizeText(filterText.trim());
    if (!q) return GUIDES;
    return GUIDES.filter((g) => {
      const locTitle = t.guides.meta[g.id]?.title ?? g.title;
      const locSummary = t.guides.meta[g.id]?.summary ?? g.summary;
      return (
        normalizeText(locTitle).includes(q) ||
        normalizeText(g.title).includes(q) ||
        normalizeText(locSummary).includes(q) ||
        normalizeText(g.summary).includes(q) ||
        g.number.includes(q)
      );
    });
  }, [filterText, t]);

  // Index View (when no guideId selected)
  if (!activeGuide) {
    const pct = Math.round((readIds.size / GUIDES.length) * 100);
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {t.guides.eyebrow}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              {t.guides.title(GUIDES.length)}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              {t.guides.subtitle}
            </p>
          </div>
          <div className="w-full md:w-72">
            <div className="relative">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={t.guides.filterPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-amber-500 shrink-0" />
            <div className="text-sm">
              <strong>{t.guides.completedOf(readIds.size, GUIDES.length)}</strong>{' '}
              <span className="text-slate-400">({pct}%)</span>
            </div>
          </div>
          <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Grouped Grid */}
        <div className="space-y-8">
          {GUIDE_CATEGORIES.map((cat) => {
            const list = filteredGuides.filter((g) => g.category === cat.id);
            if (!list.length) return null;
            return (
              <section key={cat.id} className="space-y-3">
                <h2 className="text-base font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                  <span>{cat.icon}</span>
                  <span>{t.guides.categories[cat.id] ?? cat.name}</span>
                  <span className="text-xs font-mono font-normal text-slate-400">
                    ({list.length})
                  </span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {list.map((g) => {
                    const isRead = readIds.has(g.id);
                    return (
                      <Link
                        key={g.id}
                        to={`/guias/${g.id}`}
                        className={`group rounded-2xl border p-4 transition-all flex flex-col gap-2 ${
                          isRead
                            ? 'border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/15 hover:border-emerald-500'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-amber-500/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            #{g.number}
                          </span>
                          {isRead && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {t.guides.readBadge}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {getGuideTitle(g.id, g.title)}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">
                          {getGuideSummary(g.id, g.summary)}
                        </p>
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

  // Reader View
  const isRead = readIds.has(activeGuide.id);

  return (
    <div className="max-w-7xl mx-auto pb-14">
      {/* Top Breadcrumb & Guide Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Link
            to="/guias"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500/60 text-xs font-semibold transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {t.guides.allGuides}
          </Link>
          <select
            value={activeGuide.id}
            onChange={(e) => navigate(`/guias/${e.target.value}`)}
            aria-label={t.guides.selectGuideAria}
            className="max-w-[260px] sm:max-w-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium outline-none focus:border-amber-500"
          >
            {GUIDES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.number} · {getGuideTitle(g.id, g.title)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => toggleRead(activeGuide.id)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            isRead
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500/60'
          }`}
        >
          {isRead ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
          {isRead ? t.guides.markedAsRead : t.guides.markAsRead}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_240px] gap-8 items-start">
        <article className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 sm:p-8 shadow-xs">
          <MarkdownRenderer content={activeGuide.content} />

          {/* Prev / Next Footer */}
          <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {prevGuide ? (
              <Link
                to={`/guias/${prevGuide.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 text-sm font-medium transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-amber-500" />
                <span>
                  <span className="text-xs text-slate-400 block">{t.guides.previous}</span>
                  {prevGuide.number} · {getGuideTitle(prevGuide.id, prevGuide.title)}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {nextGuide && (
              <Link
                to={`/guias/${nextGuide.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-sm font-semibold text-amber-700 dark:text-amber-300 transition-colors"
              >
                <span className="text-right">
                  <span className="text-xs opacity-75 block">{t.guides.next}</span>
                  {nextGuide.number} · {getGuideTitle(nextGuide.id, nextGuide.title)}
                </span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </article>

        {/* Right TOC */}
        {headings.length > 0 && (
          <aside className="hidden xl:block sticky top-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              <List className="w-3.5 h-3.5" />
              {t.guides.inThisGuide}
            </div>
            <ul className="space-y-1.5 text-xs">
              {headings.map((h, i) => (
                <li key={`${h.id}-${i}`} className={h.level === 3 ? 'pl-3' : ''}>
                  <a
                    href={`#${h.id}`}
                    className="block py-0.5 text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors line-clamp-2"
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
