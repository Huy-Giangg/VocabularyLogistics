import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { exportProgressJson } from '../utils/storage';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const { state, updateSettings, restoreFromJson, resetAllProgress } = useLearning();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  if (!open) return null;

  const handleExport = () => {
    const json = exportProgressJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logivocab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã tải xuống file sao lưu tiến độ.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = restoreFromJson(text);
    setStatusMsg(
      ok ? 'Khôi phục dữ liệu học tập thành công!' : 'File JSON không hợp lệ, vui lòng kiểm tra lại.',
    );
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt và sao lưu dữ liệu"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Cài đặt & Sao lưu
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Audio & Appearance */}
          <div className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Hiển thị & Phát âm
            </p>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Giao diện
              </span>
              <div className="flex gap-1.5">
                {(['light', 'dark'] as const).map((themeOpt) => (
                  <button
                    key={themeOpt}
                    type="button"
                    onClick={() => updateSettings({ theme: themeOpt })}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      state.settings.theme === themeOpt
                        ? 'bg-ocean-900 text-white dark:bg-ocean-600'
                        : 'bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {themeOpt === 'light' ? 'Sáng' : 'Tối'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Giọng đọc tiếng Anh
              </span>
              <div className="flex gap-1.5">
                {(['en-US', 'en-GB'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => updateSettings({ ttsAccent: acc })}
                    className={`rounded-lg px-3 py-1 font-mono text-xs font-bold ${
                      state.settings.ttsAccent === acc
                        ? 'bg-ocean-900 text-white dark:bg-ocean-600'
                        : 'bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {acc === 'en-US' ? 'US' : 'UK'}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Mặc định che nghĩa khi vào bài
              </span>
              <input
                type="checkbox"
                checked={state.settings.hideMeaningDefault}
                onChange={(e) => updateSettings({ hideMeaningDefault: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-ocean-600"
              />
            </label>
          </div>

          {/* Backup & Restore */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Đồng bộ thủ công (PC ↔ Điện thoại)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-4 w-4 text-ocean-600" />
                <span>Xuất file (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                <span>Khôi phục (.json)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {statusMsg && (
              <p className="rounded-xl bg-ocean-50 px-3 py-2 text-xs font-semibold text-ocean-800 dark:bg-ocean-950/60 dark:text-ocean-300">
                {statusMsg}
              </p>
            )}
          </div>

          {/* Danger Zone */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline dark:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại toàn bộ tiến độ học</span>
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 dark:bg-rose-950/40">
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                  Xóa hết dữ liệu đã học?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllProgress();
                      setConfirmReset(false);
                      setStatusMsg('Đã đặt lại toàn bộ tiến độ.');
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

