export interface VocabWord {
  id: number;
  day: number;
  indexInDay: number;
  term: string;
  abbreviation: string | null;
  ipa: string;
  meaning: string;
  example: string;
  acceptedAnswers: string[];
}

export interface DayLesson {
  day: number;
  week: 1 | 2;
  titleVi: string;
  titleEn: string;
  description: string;
  words: VocabWord[];
}

export interface VocabDataset {
  title: string;
  subtitle: string;
  days: DayLesson[];
}

export type WordStatus = 'new' | 'learning' | 'mastered';

export type ReviewGrade = 'again' | 'hard' | 'good';

export interface WordProgress {
  status: WordStatus;
  box: number; // 0..4 Leitner box
  correctCount: number;
  wrongCount: number;
  starred: boolean;
  learnedDate: string | null; // YYYY-MM-DD
  lastReviewedAt: string | null; // YYYY-MM-DD
  nextReviewAt: string | null; // YYYY-MM-DD
}

export interface DayProgress {
  studiedAt: string | null; // YYYY-MM-DD
  eveningReviews: string[]; // list of YYYY-MM-DD when evening review completed
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  wordsStudied: number;
  wordsReviewed: number;
  eveningReviewCompleted: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  ttsAccent: 'en-US' | 'en-GB';
  ttsRate: 0.8 | 1.0;
  hideMeaningDefault: boolean;
}

export interface UserProgressState {
  version: number;
  words: Record<number, WordProgress>;
  days: Record<number, DayProgress>;
  activityByDate: Record<string, DailyActivity>;
  settings: AppSettings;
}

export type RouteView =
  | { view: 'dashboard' }
  | { view: 'lesson'; day: number }
  | { view: 'review'; presetDay?: number; presetSource?: ReviewSource }
  | { view: 'practice' }
  | { view: 'glossary' };

export type ReviewSource = 'today' | 'weak' | 'srs' | 'custom';
export type ReviewMode = 'flashcard' | 'mcq' | 'typing' | 'mix';

