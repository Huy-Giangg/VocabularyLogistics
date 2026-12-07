import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  MailCheck,
  MoonStar,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';

export const Dashboard: React.FC = () => {
  const {
    dataset,
    navigate,
    recommendedDay,
    streak,
    totalMastered,
    totalStudied,
    completedDaysCount,
    todayStudiedWordIds,
    todayStudiedDays,
    dueWordIds,
    needsEveningReview,
    eveningReviewDoneToday,
    getDayStats,
  } = useLearning();

  const currentLesson =
    dataset.days.find((d) => d.day === recommendedDay) ?? dataset.days[0];
  const currentLessonStats = getDayStats(currentLesson);

  const hour = new Date().getHours();
  const isEvening = hour >= 18 || hour < 5;

  const week1 = dataset.days.filter((d) => d.week === 1);
  const week2 = dataset.days.filter((d) => d.week === 2);

  return (
    <div className="space-y-8 pb-10">
      {/* Evening Review Notification Banner */}
      {needsEveningReview ? (
        <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 p-4 shadow-sm dark:border-amber-700/60 dark:from-amber-950/50 dark:via-slate-900 dark:to-amber-950/40 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                <MoonStar className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                    NHẮC ÔN CUỐI NGÀY
                  </span>
                  {todayStudiedDays.length > 0 && (
                    <span className="text-xs font-medium text-amber-800/80 dark:text-amber-200/80">
                      Bài đã học hôm nay: Ngày {todayStudiedDays.join(', ')}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  Bạn đã học {todayStudiedWordIds.length} từ trong hôm nay — hãy ôn tập lại để khóa trí nhớ!
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  Ôn tập nhanh 3–5 phút cuối ngày bằng Flashcard, Trắc nghiệm hoặc Điền từ ngữ cảnh.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'review', presetSource: 'today' })}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-600"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Ôn tập cuối ngày ngay</span>
            </button>
          </div>
        </div>
      ) : eveningReviewDoneToday ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                Tuyệt vời! Bạn đã hoàn thành phiên ôn tập cuối ngày hôm nay.
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300/80">
                Bạn vẫn có thể luyện thêm từ khó hoặc làm bài Email thực chiến bất cứ lúc nào.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'review' })}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 sm:self-center"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Ôn tập thêm</span>
          </button>
        </div>
      ) : null}

      {/* Hero Card: Today's Lesson */}
      <section className="relative overflow-hidden rounded-3xl border border-ocean-900/10 bg-gradient-to-br from-ocean-950 via-ocean-900 to-ocean-800 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-ocean-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-ocean-100 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {isEvening ? 'BUỔI TỐI • HỌC & ÔN TẬP' : 'BÀI HỌC ĐỀ XUẤT HÔM NAY'}
              </span>
              <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200">
                Tuần {currentLesson.week} • Ngày {currentLesson.day}/15
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Ngày {currentLesson.day}: {currentLesson.titleVi}
            </h1>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-ocean-200 sm:text-sm">
              {currentLesson.titleEn}
            </p>
            <p className="text-sm leading-relaxed text-ocean-100/90 sm:text-base">
              {currentLesson.description}
            </p>

            <div className="pt-2">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ocean-100">
                <span>Tiến độ bài Ngày {currentLesson.day}</span>
                <span>{currentLessonStats.learnedCount}/10 từ đã học</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${(currentLessonStats.learnedCount / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:min-w-[230px]">
            <button
              type="button"
              onClick={() => navigate({ view: 'lesson', day: currentLesson.day })}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-extrabold text-ocean-950 shadow-md transition hover:bg-ocean-50"
            >
              <BookOpen className="h-4 w-4 text-ocean-700" />
              <span>
                {currentLessonStats.learnedCount > 0 && currentLessonStats.learnedCount < 10
                  ? `Học tiếp Ngày ${currentLesson.day}`
                  : currentLessonStats.isComplete
                    ? `Xem lại Ngày ${currentLesson.day}`
                    : `Vào học Ngày ${currentLesson.day}`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                navigate({
                  view: 'review',
                  presetSource: todayStudiedWordIds.length > 0 ? 'today' : 'srs',
                })
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4 text-amber-300" />
              <span>Ôn tập cuối ngày</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Từ đã học / Thuộc
            </span>
            <Layers className="h-4 w-4 text-ocean-600 dark:text-ocean-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {totalStudied}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 150 từ</span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            {totalMastered} từ đã thuộc vững
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Lộ trình 15 ngày
            </span>
            <CalendarCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {completedDaysCount}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 15 bài xong</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {Math.round((completedDaysCount / 15) * 100)}% lộ trình hoàn thành
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Chuỗi học (Streak)
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {streak}
            </span>
            <span className="text-xs font-semibold text-slate-400">ngày liên tiếp</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {todayStudiedWordIds.length > 0
              ? `Hôm nay đã học ${todayStudiedWordIds.length} từ`
              : 'Học 1 bài để giữ chuỗi'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đến hạn ôn tập (SRS)
            </span>
            <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {dueWordIds.length}
            </span>
            <span className="text-xs font-semibold text-slate-400">từ cần ôn</span>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'review', presetSource: 'srs' })}
            className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-ocean-700 hover:underline dark:text-ocean-400"
          >
            <span>Mở phiên ôn SRS</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </section>

      {/* 15-Day Roadmap */}
      <section className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Lộ trình 15 ngày (150 từ cốt lõi)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Mỗi ngày chỉ cần 10 từ vựng kèm ví dụ thực chiến — cuối ngày ôn lại để nhớ sâu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'practice' })}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <MailCheck className="h-4 w-4 text-ocean-600 dark:text-ocean-400" />
            <span>Bài tập tổng hợp Email (Sau 15 ngày)</span>
          </button>
        </div>

        {/* Week 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-ocean-100 px-2.5 py-1 text-xs font-extrabold text-ocean-800 dark:bg-ocean-950 dark:text-ocean-300">
              TUẦN 1 (NGÀY 1–7)
            </span>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Nền tảng các bên liên quan, quy cách hàng hóa, container, chứng từ & lịch trình
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {week1.map((day) => {
              const st = getDayStats(day);
              const isCurrent = day.day === recommendedDay;
              return (
                <button
                  key={day.day}
                  type="button"
                  onClick={() => navigate({ view: 'lesson', day: day.day })}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                    isCurrent
                      ? 'border-ocean-500 bg-ocean-50/50 ring-1 ring-ocean-500/30 dark:border-ocean-500/70 dark:bg-ocean-950/30'
                      : st.isComplete
                        ? 'border-emerald-200 bg-white dark:border-emerald-900/60 dark:bg-slate-900'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-ocean-700 dark:text-ocean-400">
                        NGÀY {String(day.day).padStart(2, '0')}
                      </span>
                      {st.isComplete && st.eveningReviewedToday ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Đã ôn ✓
                        </span>
                      ) : st.isComplete ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> 10/10 từ
                        </span>
                      ) : st.learnedCount > 0 ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {st.learnedCount}/10 từ
                        </span>
                      ) : isCurrent ? (
                        <span className="rounded-full bg-ocean-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          Hôm nay
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Chưa học
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-ocean-700 dark:text-white dark:group-hover:text-ocean-300">
                      {day.titleVi}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{day.titleEn}</p>
                  </div>

                  <div className="mt-4">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          st.isComplete ? 'bg-emerald-500' : 'bg-ocean-600'
                        }`}
                        style={{ width: `${(st.learnedCount / 10) * 100}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Week 2 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              TUẦN 2 (NGÀY 8–15)
            </span>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Incoterms, giá cước & phụ phí, thủ tục hải quan, kho bãi, hàng không & xử lý sự cố
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {week2.map((day) => {
              const st = getDayStats(day);
              const isCurrent = day.day === recommendedDay;
              return (
                <button
                  key={day.day}
                  type="button"
                  onClick={() => navigate({ view: 'lesson', day: day.day })}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                    isCurrent
                      ? 'border-ocean-500 bg-ocean-50/50 ring-1 ring-ocean-500/30 dark:border-ocean-500/70 dark:bg-ocean-950/30'
                      : st.isComplete
                        ? 'border-emerald-200 bg-white dark:border-emerald-900/60 dark:bg-slate-900'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-ocean-700 dark:text-ocean-400">
                        NGÀY {String(day.day).padStart(2, '0')}
                      </span>
                      {st.isComplete && st.eveningReviewedToday ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Đã ôn ✓
                        </span>
                      ) : st.isComplete ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> 10/10 từ
                        </span>
                      ) : st.learnedCount > 0 ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {st.learnedCount}/10 từ
                        </span>
                      ) : isCurrent ? (
                        <span className="rounded-full bg-ocean-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          Hôm nay
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Chưa học
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-ocean-700 dark:text-white dark:group-hover:text-ocean-300">
                      {day.titleVi}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{day.titleEn}</p>
                  </div>

                  <div className="mt-4">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          st.isComplete ? 'bg-emerald-500' : 'bg-ocean-600'
                        }`}
                        style={{ width: `${(st.learnedCount / 10) * 100}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Study Method Callout from abc.pdf */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ocean-50 text-ocean-700 dark:bg-ocean-950 dark:text-ocean-300">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Phương pháp học chuẩn từ Phiếu học tập 15 ngày
            </h3>
            <div className="mt-2 grid gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-3 sm:gap-4">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="font-bold text-ocean-700 dark:text-ocean-300">1. Nghe & Đọc to ví dụ:</span>{' '}
                Nhấn nút loa ở từng từ và cả câu ví dụ để quen ngữ cảnh email, chứng từ.
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="font-bold text-ocean-700 dark:text-ocean-300">2. Che nghĩa tiếng Việt:</span>{' '}
                Bật chế độ che nghĩa trong bài học để tự dịch ngược trước khi mở xem đáp án.
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <span className="font-bold text-ocean-700 dark:text-ocean-300">3. Đánh dấu & Ôn cuối ngày:</span>{' '}
                Tick Đã học xong 10 từ mỗi ngày, tối quay lại mục Ôn cuối ngày để củng cố.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

