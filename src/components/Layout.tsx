import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Target,
  Gamepad2,
  GitBranch,
  Sun,
  Moon,
  Menu,
  X,
  Cloud,
  CloudOff,
  Loader2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { GlobalSearch } from './GlobalSearch';
import { GUIDES } from '../data/guidesIndex';
import { QUESTIONS } from '../data/questions';
import { PLAYBOOKS } from '../data/playbooksMeta';
import { DIAGRAM_MODULES } from '../data/diagramsIndex';
import {
  initCloudSync,
  pullProgressFromCloud,
  saveLastVisitedRoute,
  useCloudSyncStatus,
} from '../utils/cloudSync';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: Home, badge: null, end: true },
  { to: '/guias', label: 'Guías Rápidas', icon: BookOpen, badge: String(GUIDES.length), end: false },
  { to: '/simulador', label: 'Simulador', icon: Target, badge: String(QUESTIONS.length), end: false },
  { to: '/playbooks', label: 'Playbooks', icon: Gamepad2, badge: String(PLAYBOOKS.length), end: false },
  { to: '/diagramas', label: 'Diagramas', icon: GitBranch, badge: String(DIAGRAM_MODULES.length), end: false },
];

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const syncStatus = useCloudSyncStatus();
  const location = useLocation();
  const prevRouteRef = useRef<string | null>(null);

  useEffect(() => {
    initCloudSync();
  }, []);

  useEffect(() => {
    const currentRoute = location.pathname + location.search;
    if (prevRouteRef.current === null) {
      prevRouteRef.current = currentRoute;
      return;
    }
    if (prevRouteRef.current !== currentRoute) {
      prevRouteRef.current = currentRoute;
      saveLastVisitedRoute(currentRoute);
    }
  }, [location.pathname, location.search]);

  const syncMeta =
    syncStatus === 'saving'
      ? {
          label: 'Guardando...',
          title: 'Guardando progreso en la nube...',
          className:
            'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
          icon: <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />,
        }
      : syncStatus === 'offline'
      ? {
          label: 'Sin conexión',
          title: 'Sin conexión con la nube. Haz clic para reintentar.',
          className:
            'border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-amber-500/50',
          icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
        }
      : {
          label: 'Sincronizado',
          title: 'Progreso sincronizado en la nube',
          className:
            'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          icon: <Cloud className="w-3.5 h-3.5 shrink-0" />,
        };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="h-full max-w-[1600px] mx-auto px-3 sm:px-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            aria-label="Abrir menú de navegación"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="font-extrabold text-sm tracking-tight text-slate-950 dark:text-white">
                AWS <span className="text-amber-500">SAA-C03</span> Hub
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Solutions Architect Associate
              </div>
            </div>
          </Link>

          <div className="flex-1 flex justify-center px-1 sm:px-4">
            <GlobalSearch />
          </div>

          <button
            type="button"
            onClick={() => {
              if (syncStatus === 'offline') {
                void pullProgressFromCloud();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors shrink-0 ${
              syncStatus === 'offline' ? 'cursor-pointer' : 'cursor-default'
            } ${syncMeta.className}`}
            title={syncMeta.title}
            aria-label={syncMeta.label}
          >
            {syncMeta.icon}
            <span className="hidden sm:inline">{syncMeta.label}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900 hover:border-amber-500/60 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label="Cambiar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto relative">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-20 bg-slate-950/60 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-16 left-0 z-20 h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-950 overflow-y-auto transition-transform duration-200 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-4 flex flex-col h-full">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mb-2">
              Navegación Principal
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 px-2 space-y-3">
              <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1.5">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Meta del examen SAA-C03
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Duración</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">130 min</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Preguntas</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">65</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Aprobación</span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">720 / 1000</span>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 px-2 text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
              <p>
                Basado en los proyectos abiertos de{' '}
                <a
                  href="https://github.com/ChathurangaVKD/AWS-Certified-Solutions-Architect-Associate-SAA-C03"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-amber-500"
                >
                  ChathurangaVKD
                </a>{' '}
                (MIT) y{' '}
                <a
                  href="https://github.com/RonitSachdev/aws-saa-c03-guides"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-amber-500"
                >
                  RonitSachdev
                </a>{' '}
                (CC BY 4.0).
              </p>
              <p className="mt-1.5">No afiliado ni respaldado por Amazon Web Services.</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
