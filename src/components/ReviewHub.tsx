import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  HelpCircle,
  Keyboard,
  Layers,
  MoonStar,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { ReviewGrade, ReviewMode, ReviewSource, VocabWord } from '../types/vocab';
import {
  checkTypedAnswer,
  generateMultipleChoiceOptions,
  maskTermInExample,
  McqOption,
  shuffleArray,
} from '../utils/quiz';
import { getSpeakableTerm, speakText } from '../utils/speech';

interface ReviewHubProps {
  presetDay?: number;
  presetSource?: ReviewSource;
}

interface SessionItem {
  word: VocabWord;
  itemMode: 'flashcard' | 'mcq' | 'typing';
  mcqOptions?: McqOption[];
}

interface SessionResult {
  word: VocabWord;
  correct: boolean;
  grade: ReviewGrade;
}

export const ReviewHub: React.FC<ReviewHubProps> = ({ presetDay, presetSource }) => {
  const {
    dataset,
    allWords,
    state,
    navigate,
    todayStudiedWordIds,
    todayStudiedDays,
    dueWordIds,
    weakWordIds,
    recommendedDay,
    gradeWordReview,
    markEveningReviewCompleted,
  } = useLearning();

  const defaultSource: ReviewSource =
    presetSource ?? (presetDay ? 'custom' : todayStudiedWordIds.length > 0 ? 'today' : 'custom');

  const [source, setSource] = useState<ReviewSource>(defaultSource);
  const [selectedDays, setSelectedDays] = useState<number[]>(
    presetDay ? [presetDay] : todayStudiedDays.length > 0 ? todayStudiedDays : [recommendedDay],
  );
  const [mode, setMode] = useState<ReviewMode>('mix');
  const [reverseDirection, setReverseDirection] = useState<boolean>(false);
  const [questionLimit, setQuestionLimit] = useState<number>(0); // 0 = all

  // Active session state
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [sessionItems, setSessionItems] = useState<SessionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [results, setResults] = useState<SessionResult[]>([]);

  // Per-question interaction state
  const [flashFlipped, setFlashFlipped] = useState<boolean>(false);
  const [selectedMcqWordId, setSelectedMcqWordId] = useState<number | null>(null);
  const [typedInput, setTypedInput] = useState<string>('');
  const [answerSubmitted, setAnswerSubmitted] = useState<boolean>(false);
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean>(false);

  useEffect(() => {
    if (presetDay) {
      setSource('custom');
      setSelectedDays([presetDay]);
      setPhase('setup');
    } else if (presetSource) {
      setSource(presetSource);
      setPhase('setup');
    }
  }, [presetDay, presetSource]);

  const candidateWords = useMemo(() => {
    if (source === 'today') {
      const idSet = new Set(todayStudiedWordIds);
      return allWords.filter((w) => idSet.has(w.id));
    }
    if (source === 'weak') {
      const idSet = new Set(weakWordIds);
      return allWords.filter((w) => idSet.has(w.id));
    }
    if (source === 'srs') {
      const idSet = new Set(dueWordIds);
      return allWords.filter((w) => idSet.has(w.id));
    }
    // custom
    const daySet = new Set(selectedDays);
    return allWords.filter((w) => daySet.has(w.day));
  }, [source, todayStudiedWordIds, weakWordIds, dueWordIds, selectedDays, allWords]);

  const startSessionWithWords = (wordsToReview: VocabWord[]) => {
    if (wordsToReview.length === 0) return;
    const shuffled = shuffleArray(wordsToReview);
    const sliced =
      questionLimit > 0 ? shuffled.slice(0, Math.min(questionLimit, shuffled.length)) : shuffled;

    const mixCycle: Array<'flashcard' | 'mcq' | 'typing'> = ['mcq', 'typing', 'flashcard'];
    const items: SessionItem[] = sliced.map((word, idx) => {
      const itemMode =
        mode === 'mix' ? mixCycle[idx % mixCycle.length] : mode;
      return {
        word,
        itemMode,
        mcqOptions:
          itemMode === 'mcq'
            ? generateMultipleChoiceOptions(word, allWords, reverseDirection)
            : undefined,
      };
    });

    setSessionItems(items);
    setCurrentIdx(0);
    setResults([]);
    setFlashFlipped(false);
    setSelectedMcqWordId(null);
    setTypedInput('');
    setAnswerSubmitted(false);
    setPhase('active');
  };

  const toggleDaySelection = (dayNum: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayNum) ? prev.filter((d) => d !== dayNum) : [...prev, dayNum].sort((a, b) => a - b),
    );
  };

  const currentItem = sessionItems[currentIdx];

  const handleAdvanceOrFinish = (newResult: SessionResult) => {
    const nextResults = [...results, newResult];
    setResults(nextResults);

    if (currentIdx + 1 >= sessionItems.length) {
      // Finish session
      const reviewedDays = Array.from(new Set(sessionItems.map((it) => it.word.day)));
      if (source === 'today' || todayStudiedDays.some((d) => reviewedDays.includes(d))) {
        markEveningReviewCompleted(reviewedDays);
      }
      setPhase('summary');
    } else {
      setCurrentIdx((i) => i + 1);
      setFlashFlipped(false);
      setSelectedMcqWordId(null);
      setTypedInput('');
      setAnswerSubmitted(false);
    }
  };

  const handleFlashcardGrade = (grade: ReviewGrade) => {
    if (!currentItem) return;
    gradeWordReview(currentItem.word.id, grade);
    handleAdvanceOrFinish({
      word: currentItem.word,
      correct: grade !== 'again',
      grade,
    });
  };

  const handleSelectMcq = (chosenWordId: number) => {
    if (!currentItem || answerSubmitted) return;
    const isCorrect = chosenWordId === currentItem.word.id;
    setSelectedMcqWordId(chosenWordId);
    setAnswerSubmitted(true);
    setLastAnswerCorrect(isCorrect);
    gradeWordReview(currentItem.word.id, isCorrect ? 'good' : 'again');
  };

  const handleSubmitTyping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentItem || answerSubmitted) return;
    const isCorrect = checkTypedAnswer(typedInput, currentItem.word);
    setAnswerSubmitted(true);
    setLastAnswerCorrect(isCorrect);
    gradeWordReview(currentItem.word.id, isCorrect ? 'good' : 'again');
  };

  const handleContinueAfterAnswer = () => {
    if (!currentItem) return;
    handleAdvanceOrFinish({
      word: currentItem.word,
      correct: lastAnswerCorrect,
      grade: lastAnswerCorrect ? 'good' : 'again',
    });
  };

  // Setup Screen
  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <MoonStar className="h-3.5 w-3.5" />
              <span>ÔN TẬP CUỐI NGÀY & SPACED REPETITION</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Củng cố từ vựng đã học
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Chọn nguồn từ vựng và hình thức kiểm tra phù hợp để ghi nhớ lâu dài.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'dashboard' })}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Về Tổng quan</span>
          </button>
        </div>

        {/* Step 1: Source Selection */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            1. Chọn nguồn từ cần ôn
          </h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSource('today')}
              className={`rounded-2xl border p-4 text-left transition ${
                source === 'today'
                  ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/40 dark:border-amber-500 dark:bg-amber-950/30'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Ôn bài học hôm nay
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                  {todayStudiedWordIds.length} từ
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tất cả từ bạn vừa đánh dấu đã học trong ngày hôm nay — dành cho buổi tối ôn lại.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSource('srs')}
              className={`rounded-2xl border p-4 text-left transition ${
                source === 'srs'
                  ? 'border-ocean-500 bg-ocean-50/70 ring-1 ring-ocean-500/40 dark:border-ocean-500 dark:bg-ocean-950/30'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Ôn tổng hợp đến hạn (SRS)
                </span>
                <span className="rounded-full bg-ocean-100 px-2 py-0.5 text-xs font-bold text-ocean-800 dark:bg-ocean-900/60 dark:text-ocean-200">
                  {dueWordIds.length} từ
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Các từ đã học từ trước đến lịch nhắc ôn lại hôm nay theo thuật toán lặp ngắt quãng.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSource('weak')}
              className={`rounded-2xl border p-4 text-left transition ${
                source === 'weak'
                  ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500/40 dark:border-rose-500 dark:bg-rose-950/30'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Từ khó & hay quên
                </span>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-900/60 dark:text-rose-200">
                  {weakWordIds.length} từ
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tổng hợp các từ bạn đã gắn dấu sao (★) hoặc trả lời sai ở các lần ôn trước.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSource('custom')}
              className={`rounded-2xl border p-4 text-left transition ${
                source === 'custom'
                  ? 'border-ocean-500 bg-ocean-50/70 ring-1 ring-ocean-500/40 dark:border-ocean-500 dark:bg-ocean-950/30'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Chọn ngày / tuần tùy chỉnh
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {selectedDays.length} ngày
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Ôn tự chọn theo từng ngày (Ngày 1–15), theo Tuần 1, Tuần 2 hoặc cả 150 từ.
              </p>
            </button>
          </div>

          {source === 'custom' && (
            <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Chọn nhanh:</span>
                <button
                  type="button"
                  onClick={() => setSelectedDays([1, 2, 3, 4, 5, 6, 7])}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm hover:bg-ocean-50 dark:bg-slate-700 dark:text-slate-200"
                >
                  Tuần 1 (1–7)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays([8, 9, 10, 11, 12, 13, 14, 15])}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm hover:bg-ocean-50 dark:bg-slate-700 dark:text-slate-200"
                >
                  Tuần 2 (8–15)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays(dataset.days.map((d) => d.day))}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm hover:bg-ocean-50 dark:bg-slate-700 dark:text-slate-200"
                >
                  Tất cả 150 từ
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays([])}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Bỏ chọn
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {dataset.days.map((d) => {
                  const active = selectedDays.includes(d.day);
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => toggleDaySelection(d.day)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-ocean-900 text-white dark:bg-ocean-600'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      Ngày {d.day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Step 2: Mode & Options */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            2. Hình thức ôn tập
          </h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            {[
              {
                id: 'mix' as const,
                title: 'Tổng hợp (Mix)',
                desc: 'Xen kẽ Trắc nghiệm, Điền từ & Flashcard',
                icon: Shuffle,
              },
              {
                id: 'flashcard' as const,
                title: 'Flashcard',
                desc: 'Tự nhớ nghĩa và chấm 3 mức',
                icon: Layers,
              },
              {
                id: 'mcq' as const,
                title: 'Trắc nghiệm',
                desc: 'Chọn 1 trong 4 đáp án đúng',
                icon: HelpCircle,
              },
              {
                id: 'typing' as const,
                title: 'Điền từ ngữ cảnh',
                desc: 'Gõ thuật ngữ vào câu ví dụ',
                icon: Keyboard,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-ocean-600 bg-ocean-50/70 ring-1 ring-ocean-600/30 dark:border-ocean-500 dark:bg-ocean-950/40'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      active ? 'text-ocean-700 dark:text-ocean-300' : 'text-slate-400'
                    }`}
                  />
                  <p className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={reverseDirection}
                onChange={(e) => setReverseDirection(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-ocean-600 focus:ring-ocean-500"
              />
              <span>Đảo chiều Việt → Anh (áp dụng cho Flashcard & Trắc nghiệm)</span>
            </label>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Số câu:</span>
              {[
                { label: '10 câu', value: 10 },
                { label: '20 câu', value: 20 },
                { label: 'Tất cả', value: 0 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setQuestionLimit(opt.value)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    questionLimit === opt.value
                      ? 'bg-ocean-900 text-white dark:bg-ocean-600'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Start Button */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-ocean-950 p-5 text-white shadow-md sm:flex-row sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ocean-200">
              Sẵn sàng ôn tập
            </p>
            <p className="mt-1 text-lg font-extrabold">
              {candidateWords.length > 0
                ? `Tìm thấy ${candidateWords.length} từ phù hợp`
                : 'Chưa có từ nào trong nguồn bạn chọn'}
            </p>
            {candidateWords.length === 0 && (
              <p className="mt-0.5 text-xs text-ocean-200">
                Gợi ý: Hãy vào học 1 bài trước, hoặc chuyển sang "Chọn ngày / tuần tùy chỉnh".
              </p>
            )}
          </div>

          {candidateWords.length > 0 ? (
            <button
              type="button"
              onClick={() => startSessionWithWords(candidateWords)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-amber-600 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              <span>Bắt đầu ôn tập ngay</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate({ view: 'lesson', day: recommendedDay })}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-extrabold text-ocean-950 sm:w-auto"
            >
              <span>Vào học Ngày {recommendedDay}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Summary Screen
  if (phase === 'summary') {
    const correctCount = results.filter((r) => r.correct).length;
    const accuracy = results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;
    const missedWords = results.filter((r) => !r.correct).map((r) => r.word);

    return (
      <div className="mx-auto max-w-2xl space-y-6 pb-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
            Hoàn thành phiên ôn tập!
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Bạn đã ôn xong {results.length} từ vựng Logistics.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Độ chính xác</p>
              <p className="mt-1 text-2xl font-extrabold text-ocean-700 dark:text-ocean-400">
                {accuracy}%
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nhớ tốt</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {correctCount}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cần ôn lại</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {missedWords.length}
              </p>
            </div>
          </div>

          {missedWords.length > 0 && (
            <div className="mt-6 text-left">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Các từ bạn vừa nhầm / quên ({missedWords.length} từ)
              </h2>
              <div className="mt-2 space-y-2">
                {missedWords.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-rose-200/70 bg-rose-50/50 px-3.5 py-2.5 dark:border-rose-900/50 dark:bg-rose-950/20"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{w.term}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{w.meaning}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          getSpeakableTerm(w.term),
                          state.settings.ttsAccent,
                          state.settings.ttsRate,
                        )
                      }
                      className="rounded-lg bg-white p-2 text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {missedWords.length > 0 && (
              <button
                type="button"
                onClick={() => startSessionWithWords(missedWords)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-amber-600"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Ôn lại ngay {missedWords.length} từ vừa quên</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <span>Chọn phiên ôn khác</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'dashboard' })}
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-900 px-5 py-3 text-xs font-bold text-white hover:bg-ocean-800 dark:bg-ocean-600"
            >
              <span>Về Tổng quan</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Review Stage
  if (!currentItem) return null;
  const { word, itemMode, mcqOptions } = currentItem;
  const { masked, matchedInSentence } = maskTermInExample(word.example, word);
  const progressPct = Math.round(((currentIdx + 1) / sessionItems.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-12">
      {/* Header Progress */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Thoát phiên ôn</span>
        </button>

        <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
          <Flame className="h-4 w-4 text-amber-500" />
          <span>
            Câu {currentIdx + 1} / {sessionItems.length}
          </span>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-ocean-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Mode A: Flashcard Self-Grading */}
      {itemMode === 'flashcard' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-ocean-50 px-2.5 py-1 font-mono text-xs font-bold text-ocean-700 dark:bg-ocean-950 dark:text-ocean-300">
                FLASHCARD • NGÀY {word.day}
              </span>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    getSpeakableTerm(word.term),
                    state.settings.ttsAccent,
                    state.settings.ttsRate,
                  )
                }
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 hover:bg-ocean-100 dark:bg-ocean-950 dark:text-ocean-300"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <div className="my-8 text-center">
              {reverseDirection ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Nghĩa tiếng Việt
                  </p>
                  <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {word.meaning}
                  </h2>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                    {word.term}
                  </h2>
                  <p className="mt-2 font-mono text-sm text-slate-500 dark:text-slate-400">
                    {word.ipa}
                  </p>
                </>
              )}
            </div>

            {!flashFlipped ? (
              <button
                type="button"
                onClick={() => setFlashFlipped(true)}
                className="w-full rounded-2xl bg-ocean-900 py-3.5 text-sm font-extrabold text-white transition hover:bg-ocean-800 dark:bg-ocean-600"
              >
                Lật xem đáp án
              </button>
            ) : (
              <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-800/70">
                  {reverseDirection ? (
                    <>
                      <p className="text-xl font-extrabold text-ocean-800 dark:text-ocean-300">
                        {word.term}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-500">{word.ipa}</p>
                    </>
                  ) : (
                    <p className="text-lg font-extrabold text-ocean-900 dark:text-ocean-200">
                      {word.meaning}
                    </p>
                  )}
                  <p className="mt-3 text-sm italic text-slate-600 dark:text-slate-300">
                    "{word.example}"
                  </p>
                </div>

                <p className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Mức độ nhớ của bạn?
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleFlashcardGrade('again')}
                    className="rounded-xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    Quên (Ôn lại)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFlashcardGrade('hard')}
                    className="rounded-xl border border-amber-200 bg-amber-50 py-3 text-xs font-extrabold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  >
                    Nhớ mang máng
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFlashcardGrade('good')}
                    className="rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    Thuộc lòng ✓
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode B: Multiple Choice */}
      {itemMode === 'mcq' && mcqOptions && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              TRẮC NGHIỆM • NGÀY {word.day}
            </span>
            {!reverseDirection && (
              <button
                type="button"
                onClick={() =>
                  speakText(
                    getSpeakableTerm(word.term),
                    state.settings.ttsAccent,
                    state.settings.ttsRate,
                  )
                }
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 hover:bg-ocean-100 dark:bg-ocean-950 dark:text-ocean-300"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="my-6 text-center">
            <p className="text-xs font-semibold text-slate-400">
              {reverseDirection ? 'Chọn thuật ngữ tiếng Anh tương ứng:' : 'Chọn nghĩa tiếng Việt đúng:'}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {reverseDirection ? word.meaning : word.term}
            </h2>
            {!reverseDirection && (
              <p className="mt-1 font-mono text-xs text-slate-500">{word.ipa}</p>
            )}
          </div>

          <div className="space-y-2.5">
            {mcqOptions.map((opt, idx) => {
              const isSelected = selectedMcqWordId === opt.wordId;
              const isRightOption = opt.wordId === word.id;
              let btnClass =
                'border-slate-200 bg-white text-slate-800 hover:border-ocean-400 hover:bg-ocean-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

              if (answerSubmitted) {
                if (isRightOption) {
                  btnClass =
                    'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200';
                } else if (isSelected) {
                  btnClass =
                    'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200';
                } else {
                  btnClass =
                    'border-slate-200 bg-slate-50 text-slate-400 opacity-70 dark:border-slate-800 dark:bg-slate-900';
                }
              }

              return (
                <button
                  key={opt.wordId}
                  type="button"
                  disabled={answerSubmitted}
                  onClick={() => handleSelectMcq(opt.wordId)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${btnClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <div>
                      <p className="text-sm font-bold">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="font-mono text-[11px] opacity-75">{opt.sublabel}</p>
                      )}
                    </div>
                  </div>
                  {answerSubmitted && isRightOption && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}
                  {answerSubmitted && isSelected && !isRightOption && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {answerSubmitted && (
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <span className="font-bold text-slate-800 dark:text-white">Ví dụ:</span> "{word.example}"
              </div>
              <button
                type="button"
                onClick={handleContinueAfterAnswer}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ocean-900 py-3.5 text-sm font-extrabold text-white hover:bg-ocean-800 dark:bg-ocean-600"
              >
                <span>{currentIdx + 1 >= sessionItems.length ? 'Xem tổng kết' : 'Câu tiếp theo'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mode C: Contextual Typing */}
      {itemMode === 'typing' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-mono text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              ĐIỀN TỪ NGỮ CẢNH • NGÀY {word.day}
            </span>
            <span className="font-mono text-xs text-slate-400">{word.ipa}</span>
          </div>

          <div className="my-6 space-y-3">
            <div className="rounded-2xl bg-ocean-50/70 p-4 dark:bg-ocean-950/30">
              <p className="text-xs font-bold uppercase tracking-wider text-ocean-700 dark:text-ocean-300">
                Gợi ý nghĩa tiếng Việt
              </p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {word.meaning}
              </p>
            </div>

            {matchedInSentence && (
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="text-xs font-semibold text-slate-400">Ngữ cảnh câu thực tế:</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {masked}
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitTyping} className="space-y-3">
            <input
              type="text"
              autoFocus
              disabled={answerSubmitted}
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                word.abbreviation
                  ? `Nhập thuật ngữ hoặc viết tắt (vd: ${word.abbreviation})...`
                  : 'Nhập thuật ngữ tiếng Anh...'
              }
              className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-ocean-500 focus:outline-none focus:ring-2 focus:ring-ocean-500/20 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            {!answerSubmitted ? (
              <button
                type="submit"
                className="w-full rounded-2xl bg-ocean-900 py-3.5 text-sm font-extrabold text-white transition hover:bg-ocean-800 dark:bg-ocean-600"
              >
                Kiểm tra đáp án
              </button>
            ) : (
              <div className="space-y-3">
                <div
                  className={`flex items-start gap-2.5 rounded-2xl p-4 ${
                    lastAnswerCorrect
                      ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : 'bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                  }`}
                >
                  {lastAnswerCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  )}
                  <div className="flex-1 text-sm">
                    <p className="font-extrabold">
                      {lastAnswerCorrect ? 'Chính xác!' : `Chưa đúng — Đáp án: ${word.term}`}
                    </p>
                    <p className="mt-1 text-xs opacity-90">"{word.example}"</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        getSpeakableTerm(word.term),
                        state.settings.ttsAccent,
                        state.settings.ttsRate,
                      )
                    }
                    className="rounded-lg bg-white/80 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleContinueAfterAnswer}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ocean-900 py-3.5 text-sm font-extrabold text-white hover:bg-ocean-800 dark:bg-ocean-600"
                >
                  <span>{currentIdx + 1 >= sessionItems.length ? 'Xem tổng kết' : 'Câu tiếp theo'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
};

