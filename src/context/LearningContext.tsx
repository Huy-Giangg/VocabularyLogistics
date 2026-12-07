import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import rawDataset from '../data/vocab.json';
import {
  AppSettings,
  DayLesson,
  ReviewGrade,
  ReviewSource,
  RouteView,
  UserProgressState,
  VocabDataset,
  VocabWord,
} from '../types/vocab';
import {
  addDaysToKey,
  applyReviewGrade,
  computeStreak,
  createDefaultState,
  createDefaultWordProgress,
  getDayLearnedCount,
  getDayMasteredCount,
  getDueWordIds,
  getRecommendedDay,
  getTodayKey,
  getTodayStudiedDays,
  getTodayStudiedWordIds,
  getWeakWordIds,
  importProgressJson,
  loadState,
  saveState,
} from '../utils/storage';

const dataset = rawDataset as VocabDataset;

function parseHashRoute(hash: string): RouteView {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { view: 'dashboard' };
  const dayMatch = cleaned.match(/^day\/(\d+)$/);
  if (dayMatch) {
    const dayNum = Math.min(15, Math.max(1, Number(dayMatch[1])));
    return { view: 'lesson', day: dayNum };
  }
  if (cleaned.startsWith('review')) {
    const qs = cleaned.split('?')[1] ?? '';
    const params = new URLSearchParams(qs);
    const dayParam = params.get('day');
    const sourceParam = params.get('source') as ReviewSource | null;
    return {
      view: 'review',
      presetDay: dayParam ? Number(dayParam) : undefined,
      presetSource: sourceParam ?? undefined,
    };
  }
  if (cleaned === 'practice') return { view: 'practice' };
  if (cleaned === 'glossary') return { view: 'glossary' };
  return { view: 'dashboard' };
}

function serializeHashRoute(route: RouteView): string {
  switch (route.view) {
    case 'dashboard':
      return '#/';
    case 'lesson':
      return `#/day/${route.day}`;
    case 'review': {
      const params = new URLSearchParams();
      if (route.presetDay) params.set('day', String(route.presetDay));
      if (route.presetSource) params.set('source', route.presetSource);
      const q = params.toString();
      return q ? `#/review?${q}` : '#/review';
    }
    case 'practice':
      return '#/practice';
    case 'glossary':
      return '#/glossary';
  }
}

interface LearningContextValue {
  dataset: VocabDataset;
  allWords: VocabWord[];
  state: UserProgressState;
  route: RouteView;
  navigate: (next: RouteView) => void;
  todayKey: string;
  recommendedDay: number;
  streak: number;
  totalMastered: number;
  totalStudied: number;
  completedDaysCount: number;
  todayStudiedWordIds: number[];
  todayStudiedDays: number[];
  dueWordIds: number[];
  weakWordIds: number[];
  needsEveningReview: boolean;
  eveningReviewDoneToday: boolean;
  toggleWordStudied: (wordId: number, day: number) => void;
  markDayStudied: (day: number) => void;
  toggleWordStar: (wordId: number) => void;
  gradeWordReview: (wordId: number, grade: ReviewGrade) => void;
  markEveningReviewCompleted: (reviewedDays?: number[]) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  restoreFromJson: (jsonText: string) => boolean;
  resetAllProgress: () => void;
  getDayStats: (day: DayLesson) => {
    learnedCount: number;
    masteredCount: number;
    studiedToday: boolean;
    eveningReviewedToday: boolean;
    isComplete: boolean;
  };
}

const LearningContext = createContext<LearningContextValue | null>(null);

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserProgressState>(() => loadState());
  const [route, setRoute] = useState<RouteView>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { view: 'dashboard' },
  );

  const todayKey = getTodayKey();

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteView) => {
    const hash = serializeHashRoute(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const allWords = useMemo(() => dataset.days.flatMap((d) => d.words), []);

  const recommendedDay = useMemo(() => getRecommendedDay(dataset.days, state), [state]);
  const streak = useMemo(() => computeStreak(state.activityByDate, todayKey), [state.activityByDate, todayKey]);

  const totalMastered = useMemo(
    () => allWords.filter((w) => state.words[w.id]?.status === 'mastered').length,
    [allWords, state.words],
  );

  const totalStudied = useMemo(
    () => allWords.filter((w) => state.words[w.id] && state.words[w.id].status !== 'new').length,
    [allWords, state.words],
  );

  const completedDaysCount = useMemo(
    () => dataset.days.filter((d) => getDayLearnedCount(d, state) === d.words.length).length,
    [state],
  );

  const todayStudiedWordIds = useMemo(
    () => getTodayStudiedWordIds(state, todayKey),
    [state, todayKey],
  );

  const todayStudiedDays = useMemo(
    () => getTodayStudiedDays(dataset.days, state, todayKey),
    [state, todayKey],
  );

  const dueWordIds = useMemo(() => getDueWordIds(state, todayKey), [state, todayKey]);
  const weakWordIds = useMemo(() => getWeakWordIds(state), [state]);

  const eveningReviewDoneToday = Boolean(state.activityByDate[todayKey]?.eveningReviewCompleted);
  const needsEveningReview = todayStudiedWordIds.length > 0 && !eveningReviewDoneToday;

  const toggleWordStudied = useCallback(
    (wordId: number, day: number) => {
      const today = getTodayKey();
      setState((prev) => {
        const current = prev.words[wordId] ?? createDefaultWordProgress();
        const isCurrentlyNew = current.status === 'new';
        const nextWord = isCurrentlyNew
          ? {
              ...current,
              status: 'learning' as const,
              box: Math.max(0, current.box),
              learnedDate: today,
              nextReviewAt: today,
            }
          : {
              ...current,
              status: 'new' as const,
              box: 0,
              learnedDate: null,
              nextReviewAt: null,
            };

        const nextWords = { ...prev.words, [wordId]: nextWord };
        const dayObj = dataset.days.find((d) => d.day === day);
        const dayAllStudied = dayObj
          ? dayObj.words.every((w) => {
              const wp = nextWords[w.id];
              return wp && wp.status !== 'new';
            })
          : false;

        const prevDay = prev.days[day] ?? { studiedAt: null, eveningReviews: [] };
        const nextDays = {
          ...prev.days,
          [day]: {
            ...prevDay,
            studiedAt: dayAllStudied ? prevDay.studiedAt ?? today : null,
          },
        };

        const prevActivity = prev.activityByDate[today] ?? {
          date: today,
          wordsStudied: 0,
          wordsReviewed: 0,
          eveningReviewCompleted: false,
        };

        return {
          ...prev,
          words: nextWords,
          days: nextDays,
          activityByDate: {
            ...prev.activityByDate,
            [today]: {
              ...prevActivity,
              wordsStudied: Math.max(0, prevActivity.wordsStudied + (isCurrentlyNew ? 1 : -1)),
            },
          },
        };
      });
    },
    [],
  );

  const markDayStudied = useCallback((day: number) => {
    const today = getTodayKey();
    const dayObj = dataset.days.find((d) => d.day === day);
    if (!dayObj) return;

    setState((prev) => {
      const nextWords = { ...prev.words };
      let newlyAdded = 0;

      for (const w of dayObj.words) {
        const cur = nextWords[w.id] ?? createDefaultWordProgress();
        if (cur.status === 'new') {
          newlyAdded += 1;
          nextWords[w.id] = {
            ...cur,
            status: 'learning',
            learnedDate: today,
            nextReviewAt: today,
          };
        }
      }

      const prevDay = prev.days[day] ?? { studiedAt: null, eveningReviews: [] };
      const prevActivity = prev.activityByDate[today] ?? {
        date: today,
        wordsStudied: 0,
        wordsReviewed: 0,
        eveningReviewCompleted: false,
      };

      return {
        ...prev,
        words: nextWords,
        days: {
          ...prev.days,
          [day]: {
            ...prevDay,
            studiedAt: today,
          },
        },
        activityByDate: {
          ...prev.activityByDate,
          [today]: {
            ...prevActivity,
            wordsStudied: prevActivity.wordsStudied + newlyAdded,
          },
        },
      };
    });
  }, []);

  const toggleWordStar = useCallback((wordId: number) => {
    setState((prev) => {
      const current = prev.words[wordId] ?? createDefaultWordProgress();
      return {
        ...prev,
        words: {
          ...prev.words,
          [wordId]: {
            ...current,
            starred: !current.starred,
          },
        },
      };
    });
  }, []);

  const gradeWordReview = useCallback((wordId: number, grade: ReviewGrade) => {
    const today = getTodayKey();
    setState((prev) => {
      const updatedWord = applyReviewGrade(prev.words[wordId], grade, today);
      const prevActivity = prev.activityByDate[today] ?? {
        date: today,
        wordsStudied: 0,
        wordsReviewed: 0,
        eveningReviewCompleted: false,
      };

      return {
        ...prev,
        words: {
          ...prev.words,
          [wordId]: updatedWord,
        },
        activityByDate: {
          ...prev.activityByDate,
          [today]: {
            ...prevActivity,
            wordsReviewed: prevActivity.wordsReviewed + 1,
          },
        },
      };
    });
  }, []);

  const markEveningReviewCompleted = useCallback((reviewedDays: number[] = []) => {
    const today = getTodayKey();
    setState((prev) => {
      const nextDays = { ...prev.days };
      for (const dayNum of reviewedDays) {
        const prevDay = nextDays[dayNum] ?? { studiedAt: null, eveningReviews: [] };
        if (!prevDay.eveningReviews.includes(today)) {
          nextDays[dayNum] = {
            ...prevDay,
            eveningReviews: [...prevDay.eveningReviews, today],
          };
        }
      }

      const prevActivity = prev.activityByDate[today] ?? {
        date: today,
        wordsStudied: 0,
        wordsReviewed: 0,
        eveningReviewCompleted: false,
      };

      return {
        ...prev,
        days: nextDays,
        activityByDate: {
          ...prev.activityByDate,
          [today]: {
            ...prevActivity,
            eveningReviewCompleted: true,
          },
        },
      };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const restoreFromJson = useCallback((jsonText: string): boolean => {
    const imported = importProgressJson(jsonText);
    if (!imported) return false;
    setState(imported);
    return true;
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...createDefaultState(),
      settings: prev.settings,
    }));
  }, []);

  const getDayStats = useCallback(
    (day: DayLesson) => {
      const learnedCount = getDayLearnedCount(day, state);
      const masteredCount = getDayMasteredCount(day, state);
      const dayProgress = state.days[day.day];
      const studiedToday =
        dayProgress?.studiedAt === todayKey ||
        day.words.some((w) => state.words[w.id]?.learnedDate === todayKey);
      const eveningReviewedToday = Boolean(dayProgress?.eveningReviews.includes(todayKey));
      const isComplete = learnedCount === day.words.length;
      return {
        learnedCount,
        masteredCount,
        studiedToday,
        eveningReviewedToday,
        isComplete,
      };
    },
    [state, todayKey],
  );

  // Unused helper reference check
  void addDaysToKey;

  return (
    <LearningContext.Provider
      value={{
        dataset,
        allWords,
        state,
        route,
        navigate,
        todayKey,
        recommendedDay,
        streak,
        totalMastered,
        totalStudied,
        completedDaysCount,
        todayStudiedWordIds,
        todayStudiedDays,
        dueWordIds,
        weakWordIds,
        needsEveningReview,
        eveningReviewDoneToday,
        toggleWordStudied,
        markDayStudied,
        toggleWordStar,
        gradeWordReview,
        markEveningReviewCompleted,
        updateSettings,
        restoreFromJson,
        resetAllProgress,
        getDayStats,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
};

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearning must be used inside LearningProvider');
  }
  return ctx;
}

