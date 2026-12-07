import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  List,
  RotateCcw,
  Star,
  Volume2,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { splitExampleWithMatch } from '../utils/quiz';
import { getSpeakableTerm, speakText } from '../utils/speech';

interface LessonViewProps {
  dayNumber: number;
}

export const LessonView: React.FC<LessonViewProps> = ({ dayNumber }) => {
  const {
    dataset,
    state,
    navigate,
    toggleWordStudied,
    markDayStudied,
    toggleWordStar,
    updateSettings,
    getDayStats,
  } = useLearning();

  const dayLesson = dataset.days.find((d) => d.day === dayNumber) ?? dataset.days[0];
  const dayStats = getDayStats(dayLesson);

  const [viewMode, setViewMode] = useState<'list' | 'flashcard'>('list');
  const [hideMeaning, setHideMeaning] = useState<boolean>(state.settings.hideMeaningDefault);
  const [peekedIds, setPeekedIds] = useState<Record<number, boolean>>({});
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);

  useEffect(() => {
    setPeekedIds({});
    setCardIndex(0);
    setFlipped(false);
  }, [dayNumber]);

  const currentCardWord = dayLesson.words[cardIndex] ?? dayLesson.words[0];
  const currentCardProgress = state.words[currentCardWord.id];

  useEffect(() => {
    if (viewMode !== 'flashcard') return;
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => Math.min(dayLesson.words.length - 1, i + 1));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'a') {
        speakText(getSpeakableTerm(currentCardWord.term), state.settings.ttsAccent, state.settings.ttsRate);
      } else if (e.key.toLowerCase() === 's') {
        toggleWordStar(currentCardWord.id);
      } else if (e.code === 'Enter') {
        toggleWordStudied(currentCardWord.id, dayLesson.day);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    viewMode,
    dayLesson.words.length,
    dayLesson.day,
    currentCardWord,
    state.settings.ttsAccent,
    state.settings.ttsRate,
    toggleWordStar,
    toggleWordStudied,
  ]);

  const togglePeek = (wordId: number) => {
    setPeekedIds((prev) => ({ ...prev, [wordId]: !prev[wordId] }));
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Day Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard' })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Tổng quan</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={dayLesson.day <= 1}
            onClick={() => navigate({ view: 'lesson', day: dayLesson.day - 1 })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ngày trước</span>
          </button>

          <select
            aria-label="Chọn ngày học"
            value={dayLesson.day}
            onChange={(e) => navigate({ view: 'lesson', day: Number(e.target.value) })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-sm focus:border-ocean-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {dataset.days.map((d) => (
              <option key={d.day} value={d.day}>
                Ngày {d.day}: {d.titleVi}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={dayLesson.day >= 15}
            onClick={() => navigate({ view: 'lesson', day: dayLesson.day + 1 })}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <span className="hidden sm:inline">Ngày sau</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Lesson Header Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-ocean-100 px-2.5 py-1 text-xs font-extrabold text-ocean-800 dark:bg-ocean-950 dark:text-ocean-300">
                TUẦN {dayLesson.week} • NGÀY {dayLesson.day}/15
              </span>
              {dayStats.isComplete && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đã học xong 10/10 từ
                </span>
              )}
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              {dayLesson.titleVi}
            </h1>
            <p className="mt-0.5 font-mono text-xs font-medium uppercase tracking-wide text-slate-400">
              {dayLesson.titleEn}
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{dayLesson.description}</p>
          </div>

          <div className="min-w-[220px] space-y-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span>Tiến độ bài học</span>
              <span>{dayStats.learnedCount}/10 từ</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(dayStats.learnedCount / 10) * 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Thuộc vững: {dayStats.masteredCount}/10</span>
              <span>{dayStats.eveningReviewedToday ? 'Đã ôn hôm nay ✓' : 'Chưa ôn hôm nay'}</span>
            </div>
          </div>
        </div>

        {/* Study Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'list'
                  ? 'bg-white text-ocean-800 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Danh sách 10 từ</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flashcard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'flashcard'
                  ? 'bg-white text-ocean-800 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Flashcard lật thẻ</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'list' && (
              <button
                type="button"
                onClick={() => {
                  setHideMeaning((v) => !v);
                  setPeekedIds({});
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  hideMeaning
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {hideMeaning ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{hideMeaning ? 'Đang che nghĩa tiếng Việt' : 'Che nghĩa tiếng Việt'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  ttsAccent: state.settings.ttsAccent === 'en-US' ? 'en-GB' : 'en-US',
                })
              }
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Đổi giọng đọc Anh-Mỹ / Anh-Anh"
            >
              {state.settings.ttsAccent === 'en-US' ? 'US' : 'UK'}
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  ttsRate: state.settings.ttsRate === 1.0 ? 0.8 : 1.0,
                })
              }
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Đổi tốc độ đọc"
            >
              {state.settings.ttsRate === 1.0 ? '1.0x' : '0.8x'}
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Study List */}
      {viewMode === 'list' ? (
        <div className="space-y-3">
          {dayLesson.words.map((word) => {
            const wp = state.words[word.id];
            const isStudied = Boolean(wp && wp.status !== 'new');
            const isMastered = wp?.status === 'mastered';
            const isStarred = Boolean(wp?.starred);
            const isBlurred = hideMeaning && !peekedIds[word.id];
            const segments = splitExampleWithMatch(word.example, word);

            return (
              <article
                key={word.id}
                className={`rounded-2xl border p-4 transition-all sm:p-5 ${
                  isStudied
                    ? 'border-emerald-200/90 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/15'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1 space-y-2.5">
                    {/* Term + IPA + Speak */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {word.indexInDay}
                      </span>

                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {word.term}
                      </h2>

                      {word.abbreviation && (
                        <span className="rounded-md bg-ocean-50 px-2 py-0.5 font-mono text-xs font-bold text-ocean-700 dark:bg-ocean-950 dark:text-ocean-300">
                          {word.abbreviation}
                        </span>
                      )}

                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {word.ipa}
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
                        aria-label={`Nghe phát âm ${word.term}`}
                        title="Nghe phát âm từ"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 transition hover:bg-ocean-100 dark:bg-ocean-950 dark:text-ocean-300 dark:hover:bg-ocean-900"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>

                      {isMastered && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Thuộc vững
                        </span>
                      )}
                    </div>

                    {/* Meaning (with hide/peek support) */}
                    <div>
                      <button
                        type="button"
                        onClick={() => hideMeaning && togglePeek(word.id)}
                        className={`text-left text-base font-semibold transition ${
                          isBlurred
                            ? 'cursor-pointer select-none rounded-lg bg-slate-200/80 px-3 py-1 text-transparent blur-[5px] hover:bg-slate-200 dark:bg-slate-800'
                            : 'text-ocean-900 dark:text-ocean-200'
                        }`}
                        title={isBlurred ? 'Nhấn để xem nghĩa' : undefined}
                      >
                        {word.meaning}
                      </button>
                      {isBlurred && (
                        <span className="ml-2 text-xs font-medium text-slate-400">
                          (Nhấn vào vùng mờ để hé xem nghĩa)
                        </span>
                      )}
                    </div>

                    {/* Real-world Example Sentence */}
                    <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                      <button
                        type="button"
                        onClick={() =>
                          speakText(word.example, state.settings.ttsAccent, state.settings.ttsRate)
                        }
                        aria-label="Nghe câu ví dụ"
                        title="Nghe cả câu ví dụ"
                        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm transition hover:text-ocean-700 dark:bg-slate-700 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {segments.map((seg, i) =>
                          seg.isMatch ? (
                            <mark
                              key={i}
                              className="rounded bg-amber-100 px-1 font-bold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200"
                            >
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={i}>{seg.text}</span>
                          ),
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex shrink-0 items-center gap-2 md:flex-col md:items-end">
                    <button
                      type="button"
                      onClick={() => toggleWordStudied(word.id, dayLesson.day)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        isStudied
                          ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isStudied ? 'Đã học' : 'Đánh dấu đã học'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWordStar(word.id)}
                      aria-label={isStarred ? 'Bỏ đánh dấu từ khó' : 'Đánh dấu từ khó'}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        isStarred
                          ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'border-slate-200 bg-white text-slate-500 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                      <span>{isStarred ? 'Từ khó' : 'Lưu từ khó'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Mode 2: 3D Flip Flashcards */
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>
              Thẻ {cardIndex + 1} / {dayLesson.words.length}
            </span>
            <span className="hidden sm:inline">
              Phím tắt: Space (lật thẻ) • ←/→ (chuyển thẻ) • A (nghe) • Enter (đánh dấu đã học)
            </span>
          </div>

          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === ' ') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className={`preserve-3d relative min-h-[300px] w-full cursor-pointer transition-transform duration-500 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-ocean-50 px-2.5 py-1 font-mono text-xs font-bold text-ocean-700 dark:bg-ocean-950 dark:text-ocean-300">
                    NGÀY {dayLesson.day} • TỪ #{currentCardWord.indexInDay}
                  </span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          getSpeakableTerm(currentCardWord.term),
                          state.settings.ttsAccent,
                          state.settings.ttsRate,
                        )
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 hover:bg-ocean-100 dark:bg-ocean-950 dark:text-ocean-300"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWordStar(currentCardWord.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-amber-500 dark:bg-slate-800"
                      title="Đánh dấu từ khó"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          currentCardProgress?.starred ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="my-auto py-6 text-center">
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                    {currentCardWord.term}
                  </h2>
                  <p className="mt-2 font-mono text-sm text-slate-500 dark:text-slate-400">
                    {currentCardWord.ipa}
                  </p>
                </div>

                <p className="text-center text-xs font-medium text-slate-400">
                  Nhấn vào thẻ hoặc phím Space để xem nghĩa & ví dụ
                </p>
              </div>

              {/* Back */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-ocean-200 bg-gradient-to-br from-ocean-50 via-white to-slate-50 p-6 shadow-md dark:border-ocean-800 dark:from-slate-900 dark:via-slate-900 dark:to-ocean-950 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ocean-700 dark:text-ocean-300">
                    {currentCardWord.term}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(
                        currentCardWord.example,
                        state.settings.ttsAccent,
                        state.settings.ttsRate,
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-ocean-700 shadow-sm dark:bg-slate-800 dark:text-ocean-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Nghe ví dụ</span>
                  </button>
                </div>

                <div className="my-auto space-y-4 py-4 text-center">
                  <p className="text-xl font-extrabold text-ocean-900 dark:text-white sm:text-2xl">
                    {currentCardWord.meaning}
                  </p>
                  <p className="rounded-2xl bg-white/90 p-4 text-sm leading-relaxed text-slate-700 shadow-sm dark:bg-slate-800/80 dark:text-slate-200">
                    "{currentCardWord.example}"
                  </p>
                </div>

                <p className="text-center text-xs font-medium text-slate-400">
                  Nhấn lại để quay về mặt trước
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={cardIndex === 0}
              onClick={() => {
                setFlipped(false);
                setCardIndex((i) => Math.max(0, i - 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Thẻ trước</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWordStudied(currentCardWord.id, dayLesson.day)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
                currentCardProgress && currentCardProgress.status !== 'new'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Check className="h-4 w-4" />
              <span>
                {currentCardProgress && currentCardProgress.status !== 'new'
                  ? 'Đã học từ này'
                  : 'Đánh dấu đã học'}
              </span>
            </button>

            <button
              type="button"
              disabled={cardIndex >= dayLesson.words.length - 1}
              onClick={() => {
                setFlipped(false);
                setCardIndex((i) => Math.min(dayLesson.words.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ocean-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-ocean-800 disabled:opacity-40 dark:bg-ocean-600"
            >
              <span>Thẻ tiếp</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Lesson Completion Footer */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            {dayStats.isComplete
              ? `Bạn đã học đủ 10/10 từ của Ngày ${dayLesson.day}!`
              : `Hoàn thành bài học Ngày ${dayLesson.day}`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sau khi học xong 10 từ, cuối ngày hãy quay lại làm bài kiểm tra ôn tập để nhớ lâu hơn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!dayStats.isComplete && (
            <button
              type="button"
              onClick={() => markDayStudied(dayLesson.day)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Đánh dấu đã học hết 10 từ</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              navigate({ view: 'review', presetDay: dayLesson.day, presetSource: 'custom' })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Ôn nhanh 10 từ bài này</span>
          </button>
        </div>
      </div>
    </div>
  );
};

