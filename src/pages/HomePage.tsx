import { Link } from 'react-router-dom';
import {
  BookOpen,
  Target,
  Gamepad2,
  GitBranch,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { GUIDES } from '../data/guidesIndex';
import { QUESTIONS } from '../data/questions';
import { PLAYBOOKS, getPlaybookProgress } from '../data/playbooksMeta';
import { DIAGRAM_MODULES } from '../data/diagramsIndex';
import { getLastVisitedRoute, useCloudProgressVersion } from '../utils/cloudSync';

const DOMAINS = [
  { name: 'Dominio 1 — Diseñar arquitecturas seguras', pct: 30, color: 'bg-amber-500' },
  { name: 'Dominio 2 — Diseñar arquitecturas resilientes', pct: 26, color: 'bg-sky-500' },
  { name: 'Dominio 3 — Diseñar arquitecturas de alto rendimiento', pct: 24, color: 'bg-violet-500' },
  { name: 'Dominio 4 — Diseñar arquitecturas optimizadas en costos', pct: 20, color: 'bg-emerald-500' },
];

const STUDY_PLAN = [
  { weeks: 'Semanas 1–2', focus: 'Fundamentos', detail: 'AWS Fundamentals, IAM, EC2, EBS/EFS, ELB & Auto Scaling' },
  { weeks: 'Semanas 3–4', focus: 'Almacenamiento y Datos', detail: 'S3, RDS & Aurora, DynamoDB, ElastiCache y Analytics' },
  { weeks: 'Semanas 5–6', focus: 'Redes y Seguridad', detail: 'VPC, Route 53, CloudFront, Direct Connect, KMS, WAF y SQS/SNS/Kinesis' },
  { weeks: 'Semana 7', focus: 'Temas Avanzados', detail: 'CloudWatch/CloudTrail/Config, Migration, Well-Architected, DR y Cost Optimization' },
  { weeks: 'Semana 8', focus: 'Simulacros y Trampas', detail: 'Simulacros de 65 preguntas, áreas débiles y guía #36 de trampas del examen' },
];

function getLocalProgress() {
  let readGuides = 0;
  try {
    const raw = localStorage.getItem('aws-saa-hub-read-guides');
    const arr = raw ? JSON.parse(raw) : [];
    readGuides = Array.isArray(arr) ? arr.length : 0;
  } catch {
    readGuides = 0;
  }

  let answeredQuestions = 0;
  let correctQuestions = 0;
  try {
    const raw = localStorage.getItem('saa-c03-qstats-v1');
    const obj = raw ? JSON.parse(raw) : {};
    const vals = Object.values(obj) as { last?: number }[];
    answeredQuestions = vals.length;
    correctQuestions = vals.filter((v) => v.last === 1).length;
  } catch {
    answeredQuestions = 0;
  }

  let playbooksStarted = 0;
  let totalLessonsSeen = 0;
  let totalLessons = 0;
  for (const pb of PLAYBOOKS) {
    const prog = getPlaybookProgress(pb);
    totalLessons += pb.lessonsCount;
    totalLessonsSeen += Math.min(prog.seenCount, pb.lessonsCount);
    if (prog.seenCount > 0 || prog.quizAnswered > 0) playbooksStarted++;
  }

  return {
    readGuides,
    answeredQuestions,
    correctQuestions,
    playbooksStarted,
    totalLessonsSeen,
    totalLessons,
  };
}

export function HomePage() {
  useCloudProgressVersion();
  const stats = getLocalProgress();
  const lastRoute = getLastVisitedRoute();
  const totalDiagrams = DIAGRAM_MODULES.reduce((acc, d) => acc + d.diagramCount, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-6 sm:p-10 shadow-lg">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold">
            <Award className="w-3.5 h-3.5" />
            <span>AWS Certified Solutions Architect – Associate (SAA-C03)</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Tu plataforma integral en español para aprobar el{' '}
            <span className="text-amber-400">SAA-C03</span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
            Reúne en un solo lugar las <strong>{GUIDES.length} Guías Rápidas</strong> con analogías y tarjetas de bolsillo, el <strong>Simulador de {QUESTIONS.length} preguntas</strong>, los <strong>{PLAYBOOKS.length} Playbooks interactivos</strong> y más de <strong>{totalDiagrams} diagramas Mermaid</strong> de arquitectura AWS.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            {lastRoute && lastRoute !== '/' && (
              <Link
                to={lastRoute}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors shadow-sm"
              >
                <ArrowRight className="w-4 h-4" />
                Continuar donde lo dejaste
              </Link>
            )}
            <Link
              to="/guias/06-vpc"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors shadow-sm"
            >
              <BookOpen className="w-4 h-4" />
              Empezar por Guías Rápidas
            </Link>
            <Link
              to="/simulador"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition-colors"
            >
              <Target className="w-4 h-4" />
              Abrir Simulador
            </Link>
            <Link
              to="/playbooks"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              Playbooks Interactivos
            </Link>
          </div>
        </div>
      </section>

      {/* Progress Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/guias"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-amber-500/60 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold">
              {stats.readGuides}{' '}
              <span className="text-sm font-medium text-slate-400">/ {GUIDES.length}</span>
            </div>
            <div className="font-semibold text-sm mt-0.5">Guías Rápidas</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Analogías, trampas del examen y tarjetas de bolsillo
            </p>
          </div>
        </Link>

        <Link
          to="/simulador"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-sky-500/60 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold">
              {stats.answeredQuestions}{' '}
              <span className="text-sm font-medium text-slate-400">/ {QUESTIONS.length}</span>
            </div>
            <div className="font-semibold text-sm mt-0.5">Simulador de Examen</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {stats.answeredQuestions > 0
                ? `${stats.correctQuestions} correctas en tu último intento`
                : 'Simulacros de 65 preguntas, repaso por módulo y áreas débiles'}
            </p>
          </div>
        </Link>

        <Link
          to="/playbooks"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-violet-500/60 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-500 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold">
              {stats.totalLessonsSeen}{' '}
              <span className="text-sm font-medium text-slate-400">/ {stats.totalLessons}</span>
            </div>
            <div className="font-semibold text-sm mt-0.5">Playbooks Interactivos</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {PLAYBOOKS.length} laboratorios interactivos con calculadoras y juegos
            </p>
          </div>
        </Link>

        <Link
          to="/diagramas"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-emerald-500/60 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <GitBranch className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold">
              {totalDiagrams}{' '}
              <span className="text-sm font-medium text-slate-400">diagramas</span>
            </div>
            <div className="font-semibold text-sm mt-0.5">Diagramas de Arquitectura</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {DIAGRAM_MODULES.length} módulos visuales renderizados en Mermaid
            </p>
          </div>
        </Link>
      </section>

      {/* Exam Specs + Domains */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold">Distribución de Dominios SAA-C03</h2>
          </div>
          <div className="space-y-4">
            {DOMAINS.map((d) => (
              <div key={d.name} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{d.name}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{d.pct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${d.color}`} style={{ width: `${d.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
            <div>
              <div className="text-xs text-slate-500">Duración</div>
              <div className="font-bold text-sm mt-0.5 flex items-center justify-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-500" /> 130 min
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Puntaje mínimo</div>
              <div className="font-bold text-sm mt-0.5 text-amber-600 dark:text-amber-400">720 / 1000</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Vigencia</div>
              <div className="font-bold text-sm mt-0.5">3 años</div>
            </div>
          </div>
        </div>

        {/* 8-Week Study Plan */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-sky-500" />
            <h2 className="text-lg font-bold">Ruta Sugerida de 8 Semanas</h2>
          </div>
          <div className="space-y-2.5">
            {STUDY_PLAN.map((row) => (
              <div
                key={row.weeks}
                className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80"
              >
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 sm:w-28 shrink-0">
                  {row.weeks}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{row.focus}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{row.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended High-Weight Guides */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold">Guías de Mayor Peso en el Examen</h2>
          </div>
          <Link to="/guias" className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">
            Ver las {GUIDES.length} guías →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {['06-vpc', '02-s3', '09-rds-aurora', '17-sqs-sns-kinesis', '01-iam', '36-exam-traps-keypatterns'].map((id) => {
            const g = GUIDES.find((x) => x.id === id);
            if (!g) return null;
            return (
              <Link
                key={g.id}
                to={`/guias/${g.id}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                    Guía {g.number}
                  </span>
                  <span>{g.categoryIcon}</span>
                </div>
                <div className="font-bold text-sm mt-1 text-slate-900 dark:text-white">{g.title}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{g.summary}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
