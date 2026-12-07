import React from 'react';
import {
  Anchor,
  BookOpen,
  Compass,
  Library,
  MailCheck,
  Moon,
  RotateCcw,
  Settings,
  Sun,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { RouteView } from '../types/vocab';

interface NavbarProps {
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSettings }) => {
  const {
    route,
    navigate,
    recommendedDay,
    state,
    updateSettings,
    needsEveningReview,
    todayStudiedWordIds,
  } = useLearning();

  const isDark = state.settings.theme === 'dark';

  const navItems: Array<{
    id: string;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    target: RouteView;
    active: boolean;
    badge?: number | boolean;
  }> = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      shortLabel: 'Tổng quan',
      icon: Compass,
      target: { view: 'dashboard' },
      active: route.view === 'dashboard',
    },
    {
      id: 'lesson',
      label: 'Bài học',
      shortLabel: 'Bài học',
      icon: BookOpen,
      target: { view: 'lesson', day: route.view === 'lesson' ? route.day : recommendedDay },
      active: route.view === 'lesson',
    },
    {
      id: 'review',
      label: 'Ôn cuối ngày',
      shortLabel: 'Ôn tập',
      icon: RotateCcw,
      target: { view: 'review' },
      active: route.view === 'review',
      badge: needsEveningReview ? todayStudiedWordIds.length : false,
    },
    {
      id: 'practice',
      label: 'Email thực chiến',
      shortLabel: 'Email',
      icon: MailCheck,
      target: { view: 'practice' },
      active: route.view === 'practice',
    },
    {
      id: 'glossary',
      label: 'Từ điển 150 từ',
      shortLabel: 'Từ điển',
      icon: Library,
      target: { view: 'glossary' },
      active: route.view === 'glossary',
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate({ view: 'dashboard' })}
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ocean-900 text-white shadow-sm dark:bg-ocean-600">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  LogiVocab
                </span>
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  15 NGÀY
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                150 Từ Vựng Logistics Thực Chiến
              </p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.target)}
                  className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                    item.active
                      ? 'bg-ocean-900 text-white shadow-sm dark:bg-ocean-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="ml-0.5 inline-flex items-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {typeof item.badge === 'number' ? item.badge : '!'}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Cài đặt & Sao lưu dữ liệu"
              title="Cài đặt & Sao lưu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.target)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                  item.active
                    ? 'text-ocean-700 dark:text-ocean-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge ? (
                    <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-950" />
                  ) : null}
                </div>
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

