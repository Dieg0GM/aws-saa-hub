import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Clock,
  Zap,
  BookOpen,
  Target,
  Play,
  Pause,
  Flag,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { QUESTIONS, QUESTION_MODULES } from '../data/questions';
import type { Question } from '../types';
import { notifyProgressChanged, useCloudProgressVersion } from '../utils/cloudSync';
import { useLanguage } from '../context/LanguageContext';

const PASS_RATE = 0.72;
const KEY_HIST = 'saa-c03-history-v1';
const KEY_DRAFT = 'saa-c03-draft-v1';
const KEY_QS = 'saa-c03-qstats-v1';
const KEY_REV = 'saa-c03-reviews-v1';

interface AttemptRecord {
  date: number;
  title: string;
  correct: number;
  total: number;
  pct: number;
  secs: number;
  byDomain: Record<string, [number, number]>;
}

interface QStat {
  w: number;
  c: number;
  last: number;
  t: number;
}

interface ReviewRecord {
  ids: string[];
  ans: Record<number, string[]>;
  flags: number[];
}

interface SessionQuestion extends Question {
  order: string[];
}

interface ExamSession {
  title: string;
  feedback: boolean;
  limit: number;
  left: number;
  elapsed: number;
  paused: boolean;
  i: number;
  flags: number[];
  ans: Record<number, string[]>;
  revealed: Record<number, boolean>;
  finished: boolean;
  date: number;
  qs: SessionQuestion[];
  result?: {
    correct: number;
    total: number;
    pct: number;
    byDomain: Record<string, [number, number]>;
  };
}

const store = {
  get<T>(k: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(k);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      notifyProgressChanged();
    } catch {
      // ignore
    }
  },
  del(k: string) {
    try {
      localStorage.removeItem(k);
      notifyProgressChanged();
    } catch {
      // ignore
    }
  },
};

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isRight(q: Question, sel?: string[]): boolean {
  return !!sel && sel.length === q.answer.length && q.answer.every((a) => sel.includes(a));
}

function fmtTime(s: number): string {
  const safe = Math.max(0, Math.floor(s));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const sec = safe % 60;
  return (h ? `${h}:` : '') + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}

function fmtLong(s: number): string {
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 60)}m`;
}

function aggregateHistory(hist: AttemptRecord[]): Record<string, [number, number]> {
  const agg: Record<string, [number, number]> = {};
  for (const r of hist) {
    for (const [d, v] of Object.entries(r.byDomain || {})) {
      if (!agg[d]) agg[d] = [0, 0];
      agg[d][0] += v[0];
      agg[d][1] += v[1];
    }
  }
  return agg;
}

function ExplanationBox({ q, isCorrect }: { q: Question; isCorrect?: boolean }) {
  const { t } = useLanguage();
  const borderClass =
    isCorrect === undefined
      ? 'border-amber-500'
      : isCorrect
      ? 'border-emerald-500'
      : 'border-rose-500';
  return (
    <div
      className={`mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border-l-4 ${borderClass} space-y-3 text-sm`}
    >
      <div>
        <h4 className="font-bold text-emerald-600 dark:text-emerald-400 text-xs uppercase tracking-wider mb-1.5">
          {t.simulator.explanation.correctAnswer(q.answer.length > 1)}
        </h4>
        <ul className="space-y-1.5">
          {q.answer.map((a) => (
            <li key={a} className="flex items-start gap-2">
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                {a}
              </span>
              <span className="text-slate-800 dark:text-slate-200">{q.options[a]}</span>
            </li>
          ))}
        </ul>
      </div>

      {q.why && q.why.length > 0 ? (
        <div>
          <h4 className="font-bold text-amber-600 dark:text-amber-400 text-xs uppercase tracking-wider mb-1.5">
            {t.simulator.explanation.whyCorrect}
          </h4>
          <ul className="space-y-1 text-slate-700 dark:text-slate-300">
            {q.why.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-500">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="whitespace-pre-line text-slate-700 dark:text-slate-300">{q.explanation}</p>
      )}

      {q.others && q.others.length > 0 && (
        <div>
          <h4 className="font-bold text-rose-600 dark:text-rose-400 text-xs uppercase tracking-wider mb-1.5">
            {t.simulator.explanation.whyOthersWrong}
          </h4>
          <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
            {q.others.map((o, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 shrink-0">
                  {o.l.join(' ')}
                </span>
                <span>{o.t}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function SimulatorPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<'home' | 'weak' | 'exam' | 'results'>('home');
  const [session, setSession] = useState<ExamSession | null>(null);
  const [resultFilter, setResultFilter] = useState<'all' | 'wrong' | 'flag'>('all');
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedWeakModules, setSelectedWeakModules] = useState<string[]>([]);
  const cloudVersion = useCloudProgressVersion();

  useEffect(() => {
    if (cloudVersion > 0) {
      setRefreshTick((t) => t + 1);
    }
  }, [cloudVersion]);

  const history = useMemo(() => store.get<AttemptRecord[]>(KEY_HIST, []), [refreshTick]);
  const draft = useMemo(() => store.get<ExamSession | null>(KEY_DRAFT, null), [refreshTick]);
  const qstats = useMemo(() => store.get<Record<string, QStat>>(KEY_QS, {}), [refreshTick]);
  const reviews = useMemo(() => store.get<Record<number, ReviewRecord>>(KEY_REV, {}), [refreshTick]);

  // Direct jump to question via ?q=<id> (from Global Search)
  useEffect(() => {
    const qId = searchParams.get('q');
    if (!qId) return;
    const found = QUESTIONS.find((q) => q.id === qId);
    if (found) {
      const rest = QUESTIONS.filter((q) => q.module === found.module && q.id !== found.id);
      const list = [found, ...rest];
      beginSession(list, t.simulator.sessionTitles.fromSearch(found.module), true, 0);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  // Timer tick during active exam
  useEffect(() => {
    if (view !== 'exam' || !session || session.finished || session.paused) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.finished || prev.paused) return prev;
        const nextElapsed = (prev.elapsed || 0) + 1;
        const nextLeft = prev.limit ? Math.max(0, prev.left - 1) : 0;
        const updated = { ...prev, elapsed: nextElapsed, left: nextLeft };
        if (nextElapsed % 10 === 0) store.set(KEY_DRAFT, updated);
        if (prev.limit && nextLeft <= 0) {
          finishSession(updated);
          return updated;
        }
        return updated;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [view, session?.finished, session?.paused]);

  // Keyboard shortcuts during exam
  useEffect(() => {
    if (view !== 'exam' || !session || session.finished) return;
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /INPUT|TEXTAREA|SELECT/i.test(t.tagName)) return;
      const key = e.key.toLowerCase();
      if (key === 'p') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (session?.paused) return;
      const curQ = session!.qs[session!.i];
      const idx = 'abcdef'.indexOf(key);
      if (idx >= 0 && idx < curQ.order.length) {
        e.preventDefault();
        chooseOption(curQ.order[idx]);
      } else if (key === 'arrowright') {
        goTo(session!.i + 1);
      } else if (key === 'arrowleft') {
        goTo(session!.i - 1);
      } else if (key === 'm') {
        toggleFlag();
      } else if (key === 'enter' && t?.tagName !== 'BUTTON') {
        if (session!.feedback && !session!.revealed[session!.i] && (session!.ans[session!.i] || []).length) {
          checkAnswer();
        } else {
          goTo(session!.i + 1);
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, session]);

  const weakPlan = useMemo(() => {
    const recent = history.slice(-5);
    const agg = aggregateHistory(recent);
    const rows = QUESTION_MODULES.map((mod) => {
      const qs = QUESTIONS.filter((q) => q.module === mod);
      let acc: number | null = null;
      if (agg[mod] && agg[mod][1] >= 3) {
        acc = agg[mod][0] / agg[mod][1];
      } else {
        const seen = qs.filter((q) => qstats[q.id]);
        if (seen.length >= 3) {
          acc = seen.filter((q) => qstats[q.id].last === 1).length / seen.length;
        }
      }
      const missed = qs
        .filter((q) => qstats[q.id] && qstats[q.id].last === 0)
        .sort((a, b) => (qstats[b.id]?.w || 0) - (qstats[a.id]?.w || 0));
      return {
        k: mod,
        acc,
        total: qs.length,
        seen: qs.filter((q) => qstats[q.id]).length,
        missed,
      };
    }).sort((a, b) => (a.acc ?? 1.01) - (b.acc ?? 1.01) || b.missed.length - a.missed.length);

    const weakest = rows
      .filter((r) => r.acc !== null && r.acc < 0.85)
      .slice(0, 3)
      .map((r) => ({ k: r.k, p: Math.round(100 * (r.acc ?? 0)) }));
    const totalMissed = rows.reduce((acc, r) => acc + r.missed.length, 0);
    return {
      rows,
      weakest,
      totalMissed,
      ready: history.length > 0 || Object.keys(qstats).length > 0,
    };
  }, [history, qstats]);

  function beginSession(qs: Question[], title: string, feedback = true, limit = 0) {
    const s: ExamSession = {
      title,
      feedback,
      limit,
      left: limit,
      elapsed: 0,
      paused: false,
      i: 0,
      flags: [],
      ans: {},
      revealed: {},
      finished: false,
      date: Date.now(),
      qs: qs.map((q) => ({ ...q, order: Object.keys(q.options) })),
    };
    store.set(KEY_DRAFT, s);
    setSession(s);
    setView('exam');
    window.scrollTo({ top: 0 });
  }

  function startMode(mode: 'full' | 'quick' | 'all' | 'weak' | 'module', mod?: string) {
    if (mode === 'full') {
      beginSession(shuffle(QUESTIONS).slice(0, 65), t.simulator.sessionTitles.mock, false, 130 * 60);
    } else if (mode === 'quick') {
      beginSession(shuffle(QUESTIONS).slice(0, 20), t.simulator.sessionTitles.quick, true, 0);
    } else if (mode === 'all') {
      beginSession(shuffle(QUESTIONS), t.simulator.sessionTitles.full(QUESTIONS.length), true, 0);
    } else if (mode === 'weak') {
      const defaults = weakPlan.rows
        .filter((r) => r.missed.length > 0 || (r.acc !== null && r.acc < 0.85))
        .map((r) => r.k);
      setSelectedWeakModules(defaults.length ? defaults : weakPlan.rows.slice(0, 1).map((r) => r.k));
      setView('weak');
      window.scrollTo({ top: 0 });
    } else if (mode === 'module' && mod) {
      const list = shuffle(QUESTIONS.filter((q) => q.module === mod)).sort(
        (a, b) => Number(!!qstats[a.id]) - Number(!!qstats[b.id])
      );
      beginSession(list, mod, true, 0);
    }
  }

  function buildWeakDrill(keys: string[], cap = 50, min = 10): Question[] {
    const use = weakPlan.rows.filter((r) => keys.includes(r.k));
    const picks: Question[] = [];
    for (const r of use) {
      for (const m of r.missed) {
        if (picks.length < cap) picks.push(m);
      }
    }
    const have = new Set(picks.map((q) => q.id));
    const pools = use.map((r) =>
      shuffle(QUESTIONS.filter((q) => q.module === r.k && !have.has(q.id))).sort(
        (a, b) =>
          Number(!!qstats[a.id]) - Number(!!qstats[b.id]) ||
          (qstats[a.id]?.t || 0) - (qstats[b.id]?.t || 0)
      )
    );
    for (let i = 0; picks.length < min && pools.some((p) => p.length); i++) {
      const p = pools[i % pools.length];
      const next = p.shift();
      if (next) picks.push(next);
    }
    return picks;
  }

  function updateSession(updater: (prev: ExamSession) => ExamSession) {
    setSession((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (!next.finished) store.set(KEY_DRAFT, next);
      return next;
    });
  }

  function chooseOption(k: string) {
    updateSession((prev) => {
      if (prev.feedback && prev.revealed[prev.i]) return prev;
      const q = prev.qs[prev.i];
      const cur = prev.ans[prev.i] || [];
      const nextSel = q.multi
        ? cur.includes(k)
          ? cur.filter((x) => x !== k)
          : [...cur, k]
        : [k];
      const nextAns = { ...prev.ans };
      if (nextSel.length) nextAns[prev.i] = nextSel;
      else delete nextAns[prev.i];
      return { ...prev, ans: nextAns };
    });
  }

  function toggleFlag() {
    updateSession((prev) => {
      const has = prev.flags.includes(prev.i);
      const flags = has ? prev.flags.filter((x) => x !== prev.i) : [...prev.flags, prev.i];
      return { ...prev, flags };
    });
  }

  function checkAnswer() {
    updateSession((prev) => {
      if (!prev.feedback || !(prev.ans[prev.i] || []).length || prev.revealed[prev.i]) return prev;
      return { ...prev, revealed: { ...prev.revealed, [prev.i]: true } };
    });
  }

  function goTo(idx: number) {
    updateSession((prev) => {
      if (idx < 0 || idx >= prev.qs.length) return prev;
      return { ...prev, i: idx };
    });
    window.scrollTo({ top: 0 });
  }

  function togglePause() {
    updateSession((prev) => ({ ...prev, paused: !prev.paused }));
  }

  function finishSession(target?: ExamSession) {
    const s = target || session;
    if (!s) return;
    store.del(KEY_DRAFT);
    const byDomain: Record<string, [number, number]> = {};
    let correct = 0;
    s.qs.forEach((q, idx) => {
      const ok = isRight(q, s.ans[idx]);
      if (!byDomain[q.module]) byDomain[q.module] = [0, 0];
      byDomain[q.module][1]++;
      if (ok) {
        correct++;
        byDomain[q.module][0]++;
      }
    });
    const total = s.qs.length;
    const pct = total ? Math.round((100 * correct) / total) : 0;

    const hist = store.get<AttemptRecord[]>(KEY_HIST, []);
    hist.push({
      date: s.date,
      title: s.title,
      correct,
      total,
      pct,
      secs: s.elapsed || 0,
      byDomain,
    });
    store.set(KEY_HIST, hist);

    const rvs = store.get<Record<number, ReviewRecord>>(KEY_REV, {});
    rvs[s.date] = { ids: s.qs.map((q) => q.id), ans: s.ans, flags: s.flags };
    Object.keys(rvs)
      .map(Number)
      .sort((a, b) => b - a)
      .slice(30)
      .forEach((k) => delete rvs[k]);
    store.set(KEY_REV, rvs);

    const st = store.get<Record<string, QStat>>(KEY_QS, {});
    const now = Date.now();
    s.qs.forEach((q, idx) => {
      if (!s.ans[idx]) return;
      const ok = isRight(q, s.ans[idx]);
      const cur = st[q.id] || { w: 0, c: 0, last: 0, t: now };
      if (ok) cur.c++;
      else cur.w++;
      cur.last = ok ? 1 : 0;
      cur.t = now;
      st[q.id] = cur;
    });
    store.set(KEY_QS, st);

    const finishedSession: ExamSession = {
      ...s,
      finished: true,
      paused: false,
      result: { correct, total, pct, byDomain },
    };
    setSession(finishedSession);
    setResultFilter('all');
    setView('results');
    setRefreshTick((t) => t + 1);
    window.scrollTo({ top: 0 });
  }

  function handleTryFinish() {
    if (!session) return;
    const unanswered = session.qs.length - Object.keys(session.ans).length;
    const msg = unanswered
      ? t.simulator.exam.finishConfirmUnanswered(unanswered)
      : t.simulator.exam.finishConfirmAll;
    if (window.confirm(msg)) {
      finishSession();
    }
  }

  function reviewPastAttempt(date: number) {
    const rec = history.find((h) => h.date === date);
    const rev = reviews[date];
    if (!rec || !rev) return;
    const items: { q: Question; a?: string[]; f: boolean }[] = [];
    rev.ids.forEach((id, idx) => {
      const q = QUESTIONS.find((x) => x.id === id);
      if (q) {
        items.push({ q, a: rev.ans[idx], f: (rev.flags || []).includes(idx) });
      }
    });
    const ans: Record<number, string[]> = {};
    const flags: number[] = [];
    items.forEach((x, j) => {
      if (x.a) ans[j] = x.a;
      if (x.f) flags.push(j);
    });
    setSession({
      title: `${rec.title} · ${new Date(rec.date).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES')}`,
      feedback: false,
      limit: 0,
      left: 0,
      elapsed: rec.secs || 0,
      paused: false,
      i: 0,
      flags,
      ans,
      revealed: {},
      finished: true,
      date: rec.date,
      qs: items.map((x) => ({ ...x.q, order: Object.keys(x.q.options) })),
      result: { correct: rec.correct, total: rec.total, pct: rec.pct, byDomain: rec.byDomain },
    });
    setResultFilter('all');
    setView('results');
    window.scrollTo({ top: 0 });
  }

  function exportBackup() {
    const payload = {
      app: 'saa-c03-simulator',
      version: 1,
      exported: new Date().toISOString(),
      history: store.get(KEY_HIST, []),
      qstats: store.get(KEY_QS, {}),
      reviews: store.get(KEY_REV, {}),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `saa-c03-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importBackup() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) return;
        const data = JSON.parse(await file.text());
        if (data.app !== 'saa-c03-simulator' || !Array.isArray(data.history)) {
          throw new Error('Invalid format');
        }
        const cur = store.get<AttemptRecord[]>(KEY_HIST, []);
        const seen = new Set(cur.map((r) => `${r.date}:${r.title}`));
        const add = data.history.filter((r: AttemptRecord) => !seen.has(`${r.date}:${r.title}`));
        store.set(
          KEY_HIST,
          cur.concat(add).sort((a, b) => a.date - b.date)
        );
        if (data.qstats && typeof data.qstats === 'object') {
          const st = store.get<Record<string, QStat>>(KEY_QS, {});
          for (const [id, s] of Object.entries(data.qstats as Record<string, QStat>)) {
            if (!st[id] || st[id].t < s.t) st[id] = s;
          }
          store.set(KEY_QS, st);
        }
        if (data.reviews && typeof data.reviews === 'object') {
          const rv = store.get<Record<number, ReviewRecord>>(KEY_REV, {});
          Object.assign(rv, data.reviews);
          store.set(KEY_REV, rv);
        }
        setRefreshTick((t) => t + 1);
        window.alert(
          lang === 'en'
            ? `Backup imported successfully (${add.length} new attempt${add.length === 1 ? '' : 's'}).`
            : `Respaldo importado correctamente (${add.length} intento(s) nuevo(s)).`
        );
      } catch {
        window.alert(t.simulator.importError);
      }
    };
    input.click();
  }

  // ============== WEAK-AREA PLAN VIEW ==============
  if (view === 'weak') {
    const drillPreview = buildWeakDrill(selectedWeakModules);
    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <Target className="w-5 h-5 text-amber-500" />
              {t.simulator.weakView.title}
            </h1>
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              {t.simulator.weakView.back}
            </button>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.simulator.weakView.subtitle}
          </p>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {weakPlan.rows.map((r) => {
              const checked = selectedWeakModules.includes(r.k);
              const pct = r.acc === null ? null : Math.round(100 * r.acc);
              return (
                <label
                  key={r.k}
                  className="flex items-center gap-3 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedWeakModules((prev) =>
                        prev.includes(r.k) ? prev.filter((x) => x !== r.k) : [...prev, r.k]
                      )
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{r.k}</div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct === null
                            ? 'bg-slate-400'
                            : pct >= 72
                            ? 'bg-emerald-500'
                            : pct >= 55
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    {pct === null ? (
                      <span className="text-slate-400">
                        {lang === 'en' ? 'No attempts' : 'Sin intentos'}
                      </span>
                    ) : (
                      <span className={`font-bold ${pct >= 72 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {t.simulator.weakView.accuracyLabel(pct)}
                      </span>
                    )}
                    <div className={r.missed.length ? 'text-rose-500 font-medium' : 'text-slate-400'}>
                      {r.missed.length
                        ? lang === 'en'
                          ? `${r.missed.length} to review`
                          : `${r.missed.length} por repasar`
                        : lang === 'en'
                        ? 'No misses'
                        : 'Sin fallos'}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={!drillPreview.length}
              onClick={() =>
                beginSession(
                  drillPreview,
                  t.simulator.sessionTitles.weakDrill(drillPreview.length),
                  true,
                  0
                )
              }
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
            >
              {t.simulator.weakView.startBtn(drillPreview.length)}
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
            >
              {lang === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============== EXAM ACTIVE VIEW ==============
  if (view === 'exam' && session) {
    const q = session.qs[session.i];
    const sel = session.ans[session.i] || [];
    const rev = session.feedback && !!session.revealed[session.i];
    const total = session.qs.length;
    const answered = Object.keys(session.ans).length;
    const ok = isRight(q, sel);

    return (
      <div className="max-w-7xl mx-auto space-y-5 pb-12">
        {/* Top Session Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-wrap items-center gap-3 shadow-xs">
          <div className="font-bold text-sm truncate max-w-xs sm:max-w-md">{session.title}</div>
          <div className="flex-1 min-w-[120px] flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${(100 * answered) / total}%` }}
              />
            </div>
            <span className="text-xs font-mono text-slate-500">
              {answered}/{total}
            </span>
          </div>

          <div
            className={`px-3 py-1 rounded-full font-mono text-xs font-bold flex items-center gap-1.5 ${
              session.paused || (session.limit > 0 && session.left < 600)
                ? 'bg-rose-500/15 text-rose-500'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {session.limit
              ? `${fmtTime(session.left)} ${lang === 'en' ? 'left' : 'restante'}`
              : fmtTime(session.elapsed)}
          </div>

          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-amber-500/60 cursor-pointer"
          >
            {session.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {session.paused ? t.simulator.exam.resume : t.simulator.exam.pause}
          </button>

          <button
            type="button"
            onClick={() => {
              store.set(KEY_DRAFT, session);
              setRefreshTick((t) => t + 1);
              setView('home');
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-amber-500/60 cursor-pointer"
          >
            {t.simulator.exam.saveAndExit}
          </button>
        </div>

        {session.paused ? (
          <div className="max-w-lg mx-auto my-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
            <h2 className="text-xl font-extrabold">{t.simulator.exam.pausedTitle}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.simulator.exam.pausedDesc}
            </p>
            <p className="text-sm font-mono">
              {lang === 'en' ? 'Elapsed time:' : 'Tiempo usado:'}{' '}
              <strong>{fmtTime(session.elapsed)}</strong> · {answered}/{total}{' '}
              {lang === 'en' ? 'answered' : 'respondidas'}
            </p>
            <button
              type="button"
              onClick={togglePause}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              {t.simulator.exam.resumeExamBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
            {/* Question Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                  {t.simulator.exam.questionOf(session.i + 1, total)}
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  {q.module}
                </span>
                {q.multi && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    {t.simulator.exam.chooseCount(q.answer.length)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={toggleFlag}
                  className={`ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    session.flags.includes(session.i)
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500/60'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {session.flags.includes(session.i)
                    ? t.simulator.exam.flagged
                    : t.simulator.exam.flagForReview}
                </button>
              </div>

              <p className="text-base sm:text-lg font-medium leading-relaxed whitespace-pre-line text-slate-900 dark:text-white">
                {q.q}
              </p>

              {q.multi && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'en'
                    ? `Select exactly ${q.answer.length} options. All must be correct to earn credit.`
                    : `Elige exactamente ${q.answer.length} opciones. Debes acertar todas para obtener el punto.`}
                </p>
              )}

              <div className="space-y-2.5">
                {q.order.map((k, idx) => {
                  const letter = 'ABCDEF'[idx];
                  const isSelected = sel.includes(k);
                  const isCorrectOpt = q.answer.includes(k);
                  let cls =
                    'border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/50 dark:bg-slate-950/50';
                  let badgeCls =
                    'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400';

                  if (rev) {
                    if (isCorrectOpt) {
                      cls = 'border-emerald-500 bg-emerald-500/10';
                      badgeCls = 'border-emerald-500 bg-emerald-500 text-white';
                    } else if (isSelected) {
                      cls = 'border-rose-500 bg-rose-500/10';
                      badgeCls = 'border-rose-500 bg-rose-500 text-white';
                    }
                  } else if (isSelected) {
                    cls = 'border-amber-500 bg-amber-500/10';
                    badgeCls = 'border-amber-500 bg-amber-500 text-slate-950';
                  }

                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={rev}
                      onClick={() => chooseOption(k)}
                      className={`w-full text-left flex items-start gap-3.5 p-3.5 rounded-xl border-2 transition-colors ${
                        rev ? 'cursor-default' : 'cursor-pointer'
                      } ${cls}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5 ${badgeCls}`}
                      >
                        {rev && isCorrectOpt ? '✓' : rev && isSelected ? '✗' : letter}
                      </span>
                      <span className="text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                        {q.options[k]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {rev && (
                <div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {ok
                      ? lang === 'en'
                        ? 'Correct!'
                        : '¡Correcto!'
                      : lang === 'en'
                      ? 'Incorrect'
                      : 'Incorrecto'}
                  </div>
                  <ExplanationBox q={q} isCorrect={ok} />
                </div>
              )}

              {/* Navigation Footer */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={session.i === 0}
                  onClick={() => goTo(session.i - 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> {t.simulator.exam.previous}
                </button>

                <div className="flex items-center gap-2">
                  {session.feedback && !rev && (
                    <button
                      type="button"
                      disabled={!sel.length}
                      onClick={checkAnswer}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      {t.simulator.exam.checkAnswer}
                    </button>
                  )}

                  {session.i < total - 1 ? (
                    <button
                      type="button"
                      onClick={() => goTo(session.i + 1)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
                        session.feedback && !rev
                          ? 'border border-slate-200 dark:border-slate-700'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      }`}
                    >
                      {t.simulator.exam.next} <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleTryFinish}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      {t.simulator.exam.finishExam}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Question Palette Sidebar */}
            <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-4 lg:sticky lg:top-20">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">{t.simulator.exam.navigatorTitle}</h3>
                <span className="text-xs font-mono text-slate-400">
                  {answered}/{total}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5 max-h-72 overflow-y-auto pr-1">
                {session.qs.map((_, idx) => {
                  const isCur = idx === session.i;
                  const isAns = !!session.ans[idx];
                  const isFlag = session.flags.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goTo(idx)}
                      className={`relative h-8 rounded-lg text-xs font-mono font-semibold border transition-all cursor-pointer ${
                        isCur
                          ? 'ring-2 ring-amber-500 border-amber-500'
                          : isAns
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500'
                      }`}
                    >
                      {idx + 1}
                      {isFlag && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <p>
                  {lang === 'en'
                    ? `${answered} answered · ${total - answered} remaining · ${session.flags.length} flagged`
                    : `${answered} respondidas · ${total - answered} pendientes · ${session.flags.length} marcadas`}
                </p>
                <p className="text-[11px] text-slate-400">
                  {lang === 'en' ? (
                    <>
                      Shortcuts: <kbd>A–F</kbd> select · <kbd>←/→</kbd> navigate · <kbd>M</kbd>{' '}
                      flag · <kbd>P</kbd> pause
                    </>
                  ) : (
                    <>
                      Atajos: <kbd>A–F</kbd> elegir · <kbd>←/→</kbd> navegar · <kbd>M</kbd> marcar ·{' '}
                      <kbd>P</kbd> pausar
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleTryFinish}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                {t.simulator.exam.finishExam}
              </button>
            </aside>
          </div>
        )}
      </div>
    );
  }

  // ============== RESULTS VIEW ==============
  if (view === 'results' && session && session.result) {
    const { correct, total, pct, byDomain } = session.result;
    const passed = pct >= PASS_RATE * 100;
    const domainKeys = Object.keys(byDomain);
    const items = session.qs
      .map((q, idx) => ({ q, idx, ok: isRight(q, session.ans[idx]) }))
      .filter((x) =>
        resultFilter === 'all'
          ? true
          : resultFilter === 'wrong'
          ? !x.ok
          : session.flags.includes(x.idx)
      );

    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 space-y-4">
            <div className="flex items-center gap-5">
              <div
                className={`w-28 h-28 rounded-full flex items-center justify-center border-8 shrink-0 ${
                  passed ? 'border-emerald-500 text-emerald-500' : 'border-rose-500 text-rose-500'
                }`}
              >
                <span className="text-3xl font-extrabold font-mono">{pct}%</span>
              </div>
              <div className="space-y-1">
                <h1 className="text-xl font-extrabold">
                  {passed
                    ? lang === 'en'
                      ? '🎉 Great job!'
                      : '🎉 ¡Buen trabajo!'
                    : lang === 'en'
                    ? 'Keep practicing'
                    : 'Sigue practicando'}
                </h1>
                <p className="text-sm">
                  <strong>
                    {lang === 'en' ? `${correct} of ${total}` : `${correct} de ${total}`}
                  </strong>{' '}
                  {lang === 'en' ? 'correct answers' : 'respuestas correctas'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.simulator.results.timeLabel}: <strong>{fmtTime(session.elapsed)}</strong> ·{' '}
                  {lang === 'en' ? 'Passing target: 72% (720/1000)' : 'Nota de referencia: 72% (720/1000)'}
                </p>
                <span
                  className={`inline-block text-xs font-bold ${
                    passed ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {passed ? t.simulator.results.abovePass : t.simulator.results.belowPass}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {correct < total && (
                <button
                  type="button"
                  onClick={() =>
                    beginSession(
                      session.qs.filter((q, idx) => !isRight(q, session.ans[idx])),
                      lang === 'en' ? 'Retry: incorrect questions' : 'Reintento: preguntas incorrectas',
                      true,
                      0
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {lang === 'en'
                    ? `Retry ${total - correct} incorrect`
                    : `Reintentar ${total - correct} incorrectas`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setView('home')}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                {t.simulator.results.backToSim}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 space-y-3">
            <h2 className="font-bold text-base">{t.simulator.results.accuracyByModule}</h2>
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {domainKeys.map((d) => {
                const [c, tot] = byDomain[d];
                const p = tot ? Math.round((100 * c) / tot) : 0;
                return (
                  <div key={d} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{d}</span>
                      <span className="font-mono font-bold">
                        {c}/{tot} · {p}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          p >= 72 ? 'bg-emerald-500' : p >= 55 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${p}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Review Filter */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-base">{t.simulator.results.detailedReview}</h2>
          <select
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value as 'all' | 'wrong' | 'flag')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
          >
            <option value="all">{t.simulator.results.filterAll(total)}</option>
            <option value="wrong">{t.simulator.results.filterWrong(total - correct)}</option>
            <option value="flag">{t.simulator.results.filterFlagged(session.flags.length)}</option>
          </select>
        </div>

        <div className="space-y-4">
          {items.map(({ q, idx, ok }) => {
            const sel = session.ans[idx] || [];
            return (
              <div
                key={`${q.id}-${idx}`}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {lang === 'en' ? `Q${idx + 1}` : `P${idx + 1}`}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 font-semibold">
                    {q.module}
                  </span>
                  <span className={`font-bold ${ok ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {ok
                      ? t.simulator.results.statusCorrect
                      : sel.length
                      ? t.simulator.results.statusWrong
                      : t.simulator.results.statusUnanswered}
                  </span>
                </div>
                <p className="font-medium text-sm sm:text-base whitespace-pre-line">{q.q}</p>
                <div className="space-y-1.5">
                  {q.order.map((k, optIdx) => {
                    const isAns = q.answer.includes(k);
                    const isSel = sel.includes(k);
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-sm ${
                          isAns
                            ? 'border-emerald-500/60 bg-emerald-500/10'
                            : isSel
                            ? 'border-rose-500/60 bg-rose-500/10'
                            : 'border-slate-200/70 dark:border-slate-800'
                        }`}
                      >
                        <span className="font-mono font-bold text-xs mt-0.5">
                          {isAns ? '✓' : isSel ? '✗' : 'ABCDEF'[optIdx]}
                        </span>
                        <span>
                          {q.options[k]}
                          {isSel && (
                            <em className="text-xs text-slate-500 ml-1.5">
                              ({lang === 'en' ? 'your answer' : 'tu respuesta'})
                            </em>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <ExplanationBox q={q} isCorrect={ok} />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ============== HOME VIEW ==============
  const seenCount = QUESTIONS.filter((q) => qstats[q.id]).length;
  const okCount = QUESTIONS.filter((q) => qstats[q.id]?.last === 1).length;
  const bestPct = history.length ? Math.max(...history.map((r) => r.pct)) : null;
  const avgPct = history.length
    ? Math.round(history.reduce((a, r) => a + r.pct, 0) / history.length)
    : null;
  const totalSecs = history.reduce((a, r) => a + (r.secs || 0), 0);
  const agg = aggregateHistory(history);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
          {t.simulator.eyebrow}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
          {t.simulator.title(QUESTIONS.length)}
        </h1>
        <p className="text-sm text-slate-300 mt-1 max-w-2xl">
          {t.simulator.subtitle(QUESTION_MODULES.length)}
        </p>
      </div>

      {/* Draft Resume Banner */}
      {draft && (
        <div className="rounded-2xl border-2 border-amber-500/60 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="font-bold text-sm">
                {lang === 'en' ? 'You have an unfinished exam' : 'Tienes un examen sin terminar'}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                {draft.title} · {Object.keys(draft.ans).length}/{draft.qs.length}{' '}
                {lang === 'en' ? 'answered' : 'respondidas'}
                {draft.limit
                  ? ` · ${fmtTime(draft.left)} ${lang === 'en' ? 'left' : 'restante'}`
                  : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    lang === 'en' ? 'Discard the exam in progress?' : '¿Descartar el examen en curso?'
                  )
                ) {
                  store.del(KEY_DRAFT);
                  setRefreshTick((t) => t + 1);
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
            >
              {t.simulator.discardBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setSession({ ...draft, paused: false });
                setView('exam');
              }}
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {t.simulator.resumeBtn}
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: t.simulator.stats.attempts, value: String(history.length) },
          { label: lang === 'en' ? 'Best score' : 'Mejor puntaje', value: bestPct !== null ? `${bestPct}%` : '–' },
          { label: lang === 'en' ? 'Average' : 'Promedio', value: avgPct !== null ? `${avgPct}%` : '–' },
          { label: t.simulator.stats.answered, value: `${seenCount}/${QUESTIONS.length}` },
          { label: t.simulator.stats.correct, value: String(okCount), cls: 'text-emerald-500' },
          { label: lang === 'en' ? 'Total time' : 'Tiempo total', value: fmtLong(totalSecs) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className={`text-xl font-extrabold font-mono mt-1 ${kpi.cls || ''}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Modes & History */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 items-start">
        <div className="space-y-6">
          {/* Exam Modes */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
            <h2 className="font-bold text-base">{t.simulator.startPracticeHeading}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => startMode('full')}
                className="text-left p-4 rounded-xl border-2 border-amber-500/70 bg-amber-500/10 hover:bg-amber-500/15 transition-colors space-y-1 cursor-pointer"
              >
                <Clock className="w-5 h-5 text-amber-500" />
                <div className="font-bold text-sm">{t.simulator.modes.mockTitle}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.simulator.modes.mockDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => startMode('quick')}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/70 dark:bg-slate-950/50 transition-colors space-y-1 cursor-pointer"
              >
                <Zap className="w-5 h-5 text-sky-500" />
                <div className="font-bold text-sm">{t.simulator.modes.quickTitle}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.simulator.modes.quickDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => startMode('all')}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/70 dark:bg-slate-950/50 transition-colors space-y-1 cursor-pointer"
              >
                <BookOpen className="w-5 h-5 text-violet-500" />
                <div className="font-bold text-sm">{t.simulator.modes.fullTitle}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.simulator.modes.fullDesc(QUESTIONS.length)}
                </p>
              </button>

              <button
                type="button"
                disabled={!weakPlan.ready}
                onClick={() => startMode('weak')}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 disabled:opacity-45 bg-slate-50/70 dark:bg-slate-950/50 transition-colors space-y-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <Target className="w-5 h-5 text-rose-500" />
                <div className="font-bold text-sm">{t.simulator.modes.weakTitle}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {weakPlan.ready
                    ? t.simulator.modes.weakDescCount(weakPlan.totalMissed)
                    : t.simulator.modes.weakDescLocked}
                </p>
              </button>
            </div>
          </div>

          {/* Practice by Module */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
            <h2 className="font-bold text-base">{t.simulator.byModuleHeading}</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {QUESTION_MODULES.map((mod) => {
                const modQs = QUESTIONS.filter((q) => q.module === mod);
                const seen = modQs.filter((q) => qstats[q.id]).length;
                const cov = modQs.length ? Math.round((100 * seen) / modQs.length) : 0;
                const a = agg[mod];
                const pct = a && a[1] ? Math.round((100 * a[0]) / a[1]) : null;
                return (
                  <div key={mod} className="py-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{mod}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {seen}/{modQs.length}
                      </span>
                      <span className="flex-1" />
                      {pct !== null && (
                        <span
                          className={`text-xs font-mono font-bold ${
                            pct >= 72 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {pct}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => startMode('module', mod)}
                        className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-xs font-semibold cursor-pointer"
                      >
                        {seen >= modQs.length
                          ? t.simulator.moduleActions.again
                          : seen
                          ? t.simulator.moduleActions.continue
                          : t.simulator.moduleActions.start}
                      </button>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          cov >= 100 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${cov}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* History & Backup */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
          <h2 className="font-bold text-base">{t.simulator.historyHeading}</h2>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.simulator.historyEmpty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                    <th className="text-left py-2">{t.simulator.tableHeaders.date}</th>
                    <th className="text-left py-2">{t.simulator.tableHeaders.exam}</th>
                    <th className="text-right py-2">%</th>
                    <th className="text-right py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {history
                    .slice()
                    .reverse()
                    .slice(0, 12)
                    .map((r) => (
                      <tr key={`${r.date}-${r.title}`}>
                        <td className="py-2 whitespace-nowrap text-slate-500">
                          {new Date(r.date).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES')}
                        </td>
                        <td className="py-2 pr-2 max-w-[140px] truncate">{r.title}</td>
                        <td
                          className={`py-2 text-right font-mono font-bold ${
                            r.pct >= PASS_RATE * 100 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {r.pct}%
                        </td>
                        <td className="py-2 text-right">
                          {reviews[r.date] ? (
                            <button
                              type="button"
                              onClick={() => reviewPastAttempt(r.date)}
                              className="text-amber-600 dark:text-amber-400 hover:underline font-semibold cursor-pointer"
                            >
                              {t.simulator.reviewBtn}
                            </button>
                          ) : (
                            '–'
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={exportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-amber-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {t.simulator.exportBtn}
            </button>
            <button
              type="button"
              onClick={importBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-amber-500 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> {t.simulator.importBtn}
            </button>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.simulator.clearHistoryConfirm)) {
                    store.del(KEY_HIST);
                    store.del(KEY_QS);
                    store.del(KEY_REV);
                    setRefreshTick((t) => t + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> {t.simulator.clearHistoryBtn}
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            {t.simulator.syncNote}
          </p>
        </div>
      </div>
    </div>
  );
}
