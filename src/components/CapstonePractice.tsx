import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  MailCheck,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { CAPSTONE_SCENARIOS, CapstoneBlank } from '../data/capstone';
import { useLearning } from '../context/LearningContext';

function normalizeBlank(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

export const CapstonePractice: React.FC = () => {
  const { navigate } = useLearning();
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<boolean>(false);
  const [showOfficial, setShowOfficial] = useState<boolean>(false);

  const allBlanks: CapstoneBlank[] = CAPSTONE_SCENARIOS.flatMap((s) => s.blanks);

  const isBlankCorrect = (blank: CapstoneBlank): boolean => {
    const val = normalizeBlank(inputs[blank.id] ?? '');
    if (!val) return false;
    return blank.acceptedAnswers.some((ans) => normalizeBlank(ans) === val);
  };

  const score = checked ? allBlanks.filter((b) => isBlankCorrect(b)).length : 0;

  const handleReset = () => {
    setInputs({});
    setChecked(false);
    setShowOfficial(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean-100 px-3 py-1 text-xs font-bold text-ocean-800 dark:bg-ocean-950 dark:text-ocean-300">
            <MailCheck className="h-3.5 w-3.5" />
            <span>BÀI TẬP TỔNG HỢP THỰC CHIẾN (SAU 15 NGÀY)</span>
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Điền thuật ngữ vào Email Logistics thực tế
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Dựa theo 2 tình huống email chuẩn trong phiếu học tập — nhập từ viết tắt hoặc cụm từ đầy đủ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard' })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Về Tổng quan</span>
        </button>
      </div>

      {checked && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            score === allBlanks.length
              ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40'
              : 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <CheckCircle2
              className={`h-6 w-6 shrink-0 ${
                score === allBlanks.length ? 'text-emerald-600' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Kết quả: {score} / {allBlanks.length} chỗ trống chính xác
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {score === allBlanks.length
                  ? 'Xuất sắc! Bạn đã nắm vững thuật ngữ viết email xuất nhập khẩu.'
                  : 'Kiểm tra lại các ô màu đỏ hoặc bấm "Hiện đáp án đối chiếu" để xem đáp án chuẩn.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowOfficial((v) => !v)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{showOfficial ? 'Ẩn đáp án đối chiếu' : 'Hiện đáp án đối chiếu'}</span>
          </button>
        </div>
      )}

      <div className="space-y-5">
        {CAPSTONE_SCENARIOS.map((scenario) => {
          const blankMap = new Map(scenario.blanks.map((b) => [b.id, b]));
          return (
            <section
              key={scenario.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {scenario.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {scenario.subtitle}
                </p>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm leading-9 text-slate-800 dark:bg-slate-800/60 dark:text-slate-100 sm:p-5 sm:text-base sm:leading-10">
                {scenario.segments.map((seg, i) => {
                  if (seg.type === 'text') {
                    return <span key={i}>{seg.value}</span>;
                  }
                  const blank = seg.blankId ? blankMap.get(seg.blankId) : undefined;
                  if (!blank) return null;

                  const correct = checked && isBlankCorrect(blank);
                  const wrong = checked && !isBlankCorrect(blank);

                  return (
                    <span key={i} className="mx-1 inline-flex flex-wrap items-center gap-1 align-baseline">
                      <span className="font-mono text-xs font-bold text-ocean-700 dark:text-ocean-400">
                        ({blank.id})
                      </span>
                      <input
                        type="text"
                        value={inputs[blank.id] ?? ''}
                        onChange={(e) =>
                          setInputs((prev) => ({ ...prev, [blank.id]: e.target.value }))
                        }
                        placeholder="..."
                        aria-label={`Ô trống ${blank.id}: ${blank.hint}`}
                        className={`w-36 rounded-lg border px-2.5 py-0.5 font-mono text-sm font-bold leading-6 focus:outline-none focus:ring-2 ${
                          correct
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : wrong
                              ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                              : 'border-slate-300 bg-white text-slate-900 focus:border-ocean-500 focus:ring-ocean-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white'
                        }`}
                      />
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        ({blank.hint})
                      </span>
                      {checked && (
                        correct ? (
                          <CheckCircle2 className="inline h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="inline h-4 w-4 text-rose-600" />
                        )
                      )}
                    </span>
                  );
                })}
              </div>

              {showOfficial && (
                <div className="mt-4 rounded-2xl border border-ocean-200 bg-ocean-50/50 p-4 dark:border-ocean-900/50 dark:bg-ocean-950/20">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ocean-800 dark:text-ocean-300">
                    Đáp án đối chiếu
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {scenario.blanks.map((b) => (
                      <span
                        key={b.id}
                        className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-bold text-slate-800 shadow-sm dark:bg-slate-800 dark:text-slate-100"
                      >
                        ({b.id}) {b.officialAnswer}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="inline-flex items-center gap-2 rounded-2xl bg-ocean-900 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-ocean-800 dark:bg-ocean-600"
        >
          <Send className="h-4 w-4" />
          <span>Chấm điểm bài làm</span>
        </button>

        <button
          type="button"
          onClick={() => setShowOfficial((v) => !v)}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <Eye className="h-4 w-4" />
          <span>{showOfficial ? 'Ẩn đáp án' : 'Xem đáp án chuẩn'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Làm lại</span>
        </button>
      </div>
    </div>
  );
};

