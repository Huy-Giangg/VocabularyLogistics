import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Search, Star, Volume2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { getSpeakableTerm, speakText } from '../utils/speech';

type FilterTab = 'all' | 'week1' | 'week2' | 'unstudied' | 'mastered' | 'starred';

export const GlossaryView: React.FC = () => {
  const { allWords, state, navigate, toggleWordStar } = useLearning();
  const [query, setQuery] = useState<string>('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [hideMeaning, setHideMeaning] = useState<boolean>(false);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allWords.filter((w) => {
      const wp = state.words[w.id];
      if (filter === 'week1' && w.day > 7) return false;
      if (filter === 'week2' && w.day <= 7) return false;
      if (filter === 'unstudied' && wp && wp.status !== 'new') return false;
      if (filter === 'mastered' && wp?.status !== 'mastered') return false;
      if (filter === 'starred' && !wp?.starred) return false;

      if (!q) return true;
      return (
        w.term.toLowerCase().includes(q) ||
        (w.abbreviation?.toLowerCase().includes(q) ?? false) ||
        w.meaning.toLowerCase().includes(q) ||
        w.example.toLowerCase().includes(q)
      );
    });
  }, [allWords, state.words, query, filter]);

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Từ điển 150 từ Logistics cốt lõi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tra cứu nhanh theo thuật ngữ, từ viết tắt (B/L, FCL, DEM...), nghĩa tiếng Việt hoặc ví dụ.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHideMeaning((v) => !v)}
          className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            hideMeaning
              ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          {hideMeaning ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{hideMeaning ? 'Đang che nghĩa' : 'Che nghĩa để tự nhẩm'}</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm từ vựng, viết tắt hoặc nghĩa (vd: Demurrage, B/L, Pilferage, thông quan)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ocean-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all' as const, label: 'Tất cả (150)' },
            { id: 'week1' as const, label: 'Tuần 1 (Ngày 1–7)' },
            { id: 'week2' as const, label: 'Tuần 2 (Ngày 8–15)' },
            { id: 'unstudied' as const, label: 'Chưa học' },
            { id: 'mastered' as const, label: 'Đã thuộc' },
            { id: 'starred' as const, label: 'Từ khó ★' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filter === tab.id
                  ? 'bg-ocean-900 text-white dark:bg-ocean-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-xs font-semibold text-slate-400">
            Hiển thị {filteredWords.length} từ
          </span>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-2.5">
        {filteredWords.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            Không tìm thấy từ vựng nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          filteredWords.map((w) => {
            const wp = state.words[w.id];
            const isStarred = Boolean(wp?.starred);
            return (
              <div
                key={w.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-ocean-300 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate({ view: 'lesson', day: w.day })}
                      className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 hover:bg-ocean-100 hover:text-ocean-800 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Ngày {w.day}
                    </button>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {w.term}
                    </h2>
                    <span className="font-mono text-xs text-slate-400">{w.ipa}</span>
                  </div>
                  <p
                    className={`text-sm font-semibold ${
                      hideMeaning
                        ? 'inline-block rounded bg-slate-200 px-2 text-transparent blur-[4px] dark:bg-slate-800'
                        : 'text-ocean-800 dark:text-ocean-300'
                    }`}
                  >
                    {w.meaning}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{w.example}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        getSpeakableTerm(w.term),
                        state.settings.ttsAccent,
                        state.settings.ttsRate,
                      )
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 hover:bg-ocean-100 dark:bg-ocean-950 dark:text-ocean-300"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWordStar(w.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-amber-500 dark:bg-slate-800"
                    title="Đánh dấu từ khó"
                  >
                    <Star
                      className={`h-4 w-4 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`}
                    />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

