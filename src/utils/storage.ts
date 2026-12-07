import {
  AppSettings,
  DailyActivity,
  DayLesson,
  ReviewGrade,
  UserProgressState,
  WordProgress,
} from '../types/vocab';

const STORAGE_KEY = 'logivocab_state_v1';

const LEITNER_INTERVALS_DAYS = [1, 2, 4, 7, 14];

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, daysToAdd: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + daysToAdd);
  return getTodayKey(dt);
}

export function createDefaultWordProgress(): WordProgress {
  return {
    status: 'new',
    box: 0,
    correctCount: 0,
    wrongCount: 0,
    starred: false,
    learnedDate: null,
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

export function createDefaultSettings(): AppSettings {
  return {
    theme: 'light',
    ttsAccent: 'en-US',
    ttsRate: 1.0,
    hideMeaningDefault: false,
  };
}

export function createDefaultState(): UserProgressState {
  return {
    version: 1,
    words: {},
    days: {},
    activityByDate: {},
    settings: createDefaultSettings(),
  };
}

export function loadState(): UserProgressState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    return {
      version: 1,
      words: parsed.words ?? {},
      days: parsed.days ?? {},
      activityByDate: parsed.activityByDate ?? {},
      settings: {
        ...createDefaultSettings(),
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: UserProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function applyReviewGrade(
  prev: WordProgress | undefined,
  grade: ReviewGrade,
  todayKey: string = getTodayKey(),
): WordProgress {
  const base = prev ? { ...prev } : createDefaultWordProgress();
  const learnedDate = base.learnedDate ?? todayKey;

  if (grade === 'again') {
    return {
      ...base,
      learnedDate,
      box: 0,
      status: 'learning',
      wrongCount: base.wrongCount + 1,
      lastReviewedAt: todayKey,
      nextReviewAt: todayKey,
    };
  }

  if (grade === 'hard') {
    const nextBox = Math.max(1, base.box);
    return {
      ...base,
      learnedDate,
      box: nextBox,
      status: 'learning',
      correctCount: base.correctCount + 1,
      lastReviewedAt: todayKey,
      nextReviewAt: addDaysToKey(todayKey, 1),
    };
  }

  // grade === 'good'
  const nextBox = Math.min(4, base.box + 1);
  const interval = LEITNER_INTERVALS_DAYS[nextBox] ?? 14;
  return {
    ...base,
    learnedDate,
    box: nextBox,
    status: nextBox >= 1 ? 'mastered' : 'learning',
    correctCount: base.correctCount + 1,
    lastReviewedAt: todayKey,
    nextReviewAt: addDaysToKey(todayKey, interval),
  };
}

export function computeStreak(
  activityByDate: Record<string, DailyActivity>,
  todayKey: string = getTodayKey(),
): number {
  const hasActivity = (key: string) => {
    const a = activityByDate[key];
    return Boolean(a && (a.wordsStudied > 0 || a.wordsReviewed > 0 || a.eveningReviewCompleted));
  };

  let cursor = hasActivity(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  if (!hasActivity(cursor)) return 0;

  let streak = 0;
  while (hasActivity(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function getDayLearnedCount(day: DayLesson, state: UserProgressState): number {
  return day.words.filter((w) => {
    const wp = state.words[w.id];
    return wp && wp.status !== 'new';
  }).length;
}

export function getDayMasteredCount(day: DayLesson, state: UserProgressState): number {
  return day.words.filter((w) => {
    const wp = state.words[w.id];
    return wp && wp.status === 'mastered';
  }).length;
}

export function getRecommendedDay(days: DayLesson[], state: UserProgressState): number {
  for (const d of days) {
    const learnedCount = getDayLearnedCount(d, state);
    if (learnedCount < d.words.length) {
      return d.day;
    }
  }
  return 15;
}

export function getTodayStudiedWordIds(
  state: UserProgressState,
  todayKey: string = getTodayKey(),
): number[] {
  return Object.entries(state.words)
    .filter(([, wp]) => wp.learnedDate === todayKey && wp.status !== 'new')
    .map(([id]) => Number(id));
}

export function getTodayStudiedDays(
  days: DayLesson[],
  state: UserProgressState,
  todayKey: string = getTodayKey(),
): number[] {
  const todayWordSet = new Set(getTodayStudiedWordIds(state, todayKey));
  const result = new Set<number>();

  for (const d of days) {
    if (state.days[d.day]?.studiedAt === todayKey) {
      result.add(d.day);
      continue;
    }
    if (d.words.some((w) => todayWordSet.has(w.id))) {
      result.add(d.day);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function getDueWordIds(
  state: UserProgressState,
  todayKey: string = getTodayKey(),
): number[] {
  return Object.entries(state.words)
    .filter(([, wp]) => {
      if (wp.status === 'new') return false;
      if (!wp.nextReviewAt) return true;
      return wp.nextReviewAt <= todayKey;
    })
    .map(([id]) => Number(id));
}

export function getWeakWordIds(state: UserProgressState): number[] {
  return Object.entries(state.words)
    .filter(([, wp]) => wp.starred || wp.wrongCount > 0 || (wp.status === 'learning' && wp.box === 0))
    .map(([id]) => Number(id));
}

export function exportProgressJson(state: UserProgressState): string {
  return JSON.stringify(state, null, 2);
}

export function importProgressJson(raw: string): UserProgressState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.words !== 'object') {
      return null;
    }
    return {
      version: 1,
      words: parsed.words ?? {},
      days: parsed.days ?? {},
      activityByDate: parsed.activityByDate ?? {},
      settings: {
        ...createDefaultSettings(),
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return null;
  }
}

