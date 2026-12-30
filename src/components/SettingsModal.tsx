import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  X,
} from 'lucide-react';
import { UserSettings } from '../types/physics';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSave: (next: UserSettings) => void;
  onLoadDemoData: () => void;
  onResetAllData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  onLoadDemoData,
  onResetAllData,
}) => {
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-4">
      <div className="w-full max-w-lg border border-[#D6CEBC] bg-[#FAF8F4] overflow-hidden">
        <div className="h-[2px] w-full bg-[#D9531E]" />
        <div className="flex items-center justify-between border-b border-[#E5DEC9] px-6 py-4 bg-white">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-medium">
              Preferences
            </p>
            <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
              平台與導師設定
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#8C857B] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Gemini API Section */}
          <div className="space-y-3 border border-[#E5DEC9] bg-white p-4">
            <label className="flex items-center gap-2 text-[10px] font-semibold text-[#6B6359] uppercase tracking-[0.16em]">
              <KeyRound className="w-3.5 h-3.5 text-[#D9531E]" />
              Gemini API Key（選填・留空自動使用免 Key 知識庫）
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draft.geminiApiKey}
                onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                placeholder="AIzaSy...（僅儲存於本機瀏覽器 localStorage）"
                className="w-full border border-[#D6CEBC] bg-[#FAF8F4] px-3 py-2 pr-10 text-xs font-mono text-[#1C1917] placeholder:text-[#9A9287] focus:border-[#D9531E] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C857B] hover:text-[#1C1917] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mb-1">
                  Gemini Model
                </label>
                <select
                  value={draft.geminiModel}
                  onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                  className="w-full border border-[#D6CEBC] bg-[#FAF8F4] px-2.5 py-2 text-xs text-[#1C1917] focus:border-[#D9531E] focus:outline-none"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash（推薦）</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro（深度推導）</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mb-1">
                  解說語言
                </label>
                <select
                  value={draft.languageMode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      languageMode: e.target.value as UserSettings['languageMode'],
                    })
                  }
                  className="w-full border border-[#D6CEBC] bg-[#FAF8F4] px-2.5 py-2 text-xs text-[#1C1917] focus:border-[#D9531E] focus:outline-none"
                >
                  <option value="cantonese-tc">英文題＋廣東話/繁中解說</option>
                  <option value="bilingual">中英雙語並排</option>
                  <option value="english">Full English</option>
                </select>
              </div>
            </div>
          </div>

          {/* Exam Target Section */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#6B6359] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D9531E]" />
                五月考試日期 (WPH11)
              </label>
              <input
                type="date"
                value={draft.examDate}
                onChange={(e) => setDraft({ ...draft, examDate: e.target.value })}
                className="w-full border border-[#D6CEBC] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#D9531E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#6B6359] mb-1.5">
                目標等級 (Target)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['A', 'B', 'C'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setDraft({ ...draft, targetGrade: g })}
                    className={`border py-2 text-xs font-medium transition-colors cursor-pointer ${
                      draft.targetGrade === g
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                        : 'border-[#D6CEBC] bg-white text-[#6B6359] hover:border-[#1C1917]'
                    }`}
                  >
                    Grade {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Data Management */}
          <div className="border border-[#E5DEC9] bg-white p-4 space-y-2.5">
            <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#6B6359]">
              Archive & Demo Data
            </p>
            <p className="text-xs text-[#6B6359] leading-relaxed">
              可載入 3 星期示範學習紀錄預覽「每週弱項報告」趨勢曲線，或隨時重置歸零。
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onLoadDemoData();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 border border-[#1C1917] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F4] transition-colors cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                載入 3 週示範數據
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 border border-[#9B2C2C]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#9B2C2C] hover:bg-[#9B2C2C] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                清空所有紀錄
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DEC9]">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-medium text-[#57534E] hover:border-[#1C1917] transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] px-5 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#FAF8F4] transition-colors cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  已儲存
                </>
              ) : (
                '儲存設定'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
