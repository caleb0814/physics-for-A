import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
} from 'lucide-react';
import { AskContext, TopicId, UserSettings } from '../types/physics';
import { TOPICS } from '../data/syllabus';
import { WeeklyDiagnosticReport } from '../services/analytics';
import { MCQ_BANK } from '../data/mcqBank';

export type NavTab = 'dashboard' | 'labs' | 'mcq' | 'report' | 'formulas';

interface DashboardViewProps {
  report: WeeklyDiagnosticReport;
  settings: UserSettings;
  onNavigate: (tab: NavTab, options?: { topicId?: TopicId; labId?: string; wrongOnly?: boolean }) => void;
  onAsk: (ctx: AskContext) => void;
  onLoadDemoData: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  report,
  settings,
  onNavigate,
  onAsk,
  onLoadDemoData,
}) => {
  const priorityTopics = TOPICS.filter((t) => t.priorityWeak);

  return (
    <div className="space-y-10">
      {/* Editorial Maison Hero */}
      <section className="border border-[#E5DEC9] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-7 md:p-10 space-y-5 lg:border-r border-[#E5DEC9]">
            <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-[#8C857B]">
              <span className="text-[#D9531E] font-semibold">Edexcel IAL · Pearson</span>
              <span>/</span>
              <span>WPH11 · WPH12 · WPH13</span>
              <span>/</span>
              <span>Target Grade {settings.targetGrade}</span>
            </div>

            <h1 className="font-editorial text-4xl md:text-5xl font-semibold tracking-tight text-[#1C1917] leading-[1.12]">
              五月 AS Physics 精研作戰室
            </h1>

            <p className="max-w-xl text-sm text-[#57534E] leading-relaxed">
              專為五月水平測試打造的個人化溫習典藏：透過 6 組互動物理模型直觀拆解力學與波動，配合 {MCQ_BANK.length} 題精選 Past Paper 選擇題與每週弱項診斷；任何公式、圖像或選項，一按即可請導師即席批註。
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('labs', { labId: 'studio-3d' })}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#D9531E] px-5 py-3 text-xs uppercase tracking-[0.14em] font-medium text-[#FAF8F4] transition-colors cursor-pointer"
              >
                <span>進入 3D 立體實驗室</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mcq', { topicId: 'kinematics-dynamics' })}
                className="inline-flex items-center gap-2 border border-[#1C1917] bg-white hover:bg-[#FAF8F4] px-5 py-3 text-xs uppercase tracking-[0.14em] font-medium text-[#1C1917] transition-colors cursor-pointer"
              >
                <span>Unit 1 選擇題實戰</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex items-center gap-2 border border-[#E5DEC9] bg-[#FAF8F4] hover:border-[#D9531E] px-5 py-3 text-xs uppercase tracking-[0.14em] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
              >
                <span>查閱本週診斷</span>
              </button>
            </div>
          </div>

          {/* Right Countdown Atelier Panel */}
          <div className="lg:col-span-4 bg-[#FAF8F4] p-7 md:p-10 flex flex-col justify-between gap-6 border-t lg:border-t-0 border-[#E5DEC9]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9531E] font-semibold">
                Countdown to May Exam
              </p>
              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-editorial text-6xl font-semibold text-[#1C1917] leading-none">
                  {report.daysToExam}
                </span>
                <span className="text-xs uppercase tracking-[0.16em] text-[#6B6359]">
                  Days · {report.weeksToExam} Weeks
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-5 border-t border-[#E5DEC9] text-xs">
              <div className="flex justify-between">
                <span className="text-[#8C857B]">預計開考日</span>
                <span className="font-mono text-[#1C1917]">{settings.examDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8C857B]">本週完成題目</span>
                <span className="font-mono text-[#1C1917]">{report.totalAttemptsThisWeek} 題</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8C857B]">本週標記疑問</span>
                <span className="font-mono text-[#D9531E]">{report.totalConfusionsThisWeek} 次</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 4-Column Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E5DEC9]">
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Completed MCQs</p>
          <p className="mt-2 font-editorial text-3xl font-semibold text-[#1C1917]">
            {report.totalAttemptsAllTime}
            <span className="text-sm font-sans font-normal text-[#8C857B] ml-1.5">
              / {MCQ_BANK.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#6B6359]">本週完成 {report.totalAttemptsThisWeek} 題</p>
        </div>

        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Overall Accuracy</p>
          <p className="mt-2 font-editorial text-3xl font-semibold text-[#1C1917]">
            {report.totalAttemptsAllTime > 0 ? `${report.overallAccuracyAllTime}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#6B6359]">Grade A 基準線：80%</p>
        </div>

        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Primary Weakness</p>
          <p className="mt-2 font-editorial text-xl font-semibold text-[#9B2C2C] truncate">
            {report.topWeakTopics[0]?.nameZh ?? '—'}
          </p>
          <p className="mt-1 text-xs text-[#6B6359] truncate">
            {report.topWeakTopics[0]?.unit} · {report.topWeakTopics[0]?.nameEn}
          </p>
        </div>

        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Logged Inquiries</p>
          <p className="mt-2 font-editorial text-3xl font-semibold text-[#1C1917]">
            {report.confusionHotspots.reduce((s, h) => s + h.count, 0)}
          </p>
          <p className="mt-1 text-xs text-[#6B6359]">自動匯入每週弱項檔案</p>
        </div>
      </section>

      {/* Priority Weak Topics Collection */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#E5DEC9] pb-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-semibold">
              Curated Focus · WPH11 Core
            </p>
            <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#1C1917] mt-0.5">
              三大重點突破課題
            </h2>
          </div>
          {report.totalAttemptsAllTime === 0 && (
            <button
              type="button"
              onClick={onLoadDemoData}
              className="text-xs uppercase tracking-[0.14em] text-[#D9531E] hover:text-[#B84214] underline underline-offset-4 cursor-pointer self-start sm:self-auto"
            >
              載入 3 週示範數據預覽週報
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {priorityTopics.map((topic, idx) => {
            const stat = report.topicStats.find((s) => s.topicId === topic.id);
            const labMap: Record<string, string> = {
              'kinematics-dynamics': 'projectile',
              'forces-moments-energy': 'inclined-moments',
              materials: 'materials-fluids',
            };
            return (
              <article
                key={topic.id}
                className="border border-[#E5DEC9] bg-white p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                    <span className="text-[#D9531E] font-semibold">
                      0{idx + 1} · {topic.unit}
                    </span>
                    <span className="font-mono text-[#6B6359]">
                      {stat && stat.attempts > 0
                        ? `${stat.accuracy}% (${stat.correct}/${stat.attempts})`
                        : '未測驗'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                      {topic.nameEn}
                    </h3>
                    <p className="text-xs text-[#6B6359] mt-0.5">{topic.nameZh}</p>
                  </div>

                  <p className="text-xs text-[#57534E] leading-relaxed">{topic.description}</p>

                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {topic.keyConcepts.slice(0, 3).map((kc) => (
                      <button
                        key={kc}
                        type="button"
                        data-askable="true"
                        onClick={() =>
                          onAsk({
                            id: `dash-kc-${topic.id}-${kc}`,
                            topicId: topic.id,
                            title: kc,
                            snippet: `${topic.nameEn} — ${kc}`,
                            sourceType: 'selection',
                            extraContext: `學生喺總覽頁點擊咗重點概念「${kc}」，想先快速掌握基本原理同考點。`,
                          })
                        }
                        className="inline-flex items-center gap-1 border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1 text-[11px] text-[#4A433C] hover:border-[#D9531E] hover:text-[#B84214] transition-colors cursor-pointer"
                      >
                        <span>{kc}</span>
                        <ArrowUpRight className="w-2.5 h-2.5 text-[#D9531E]" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-[#E5DEC9]">
                  <button
                    type="button"
                    onClick={() => onNavigate('labs', { labId: labMap[topic.id] })}
                    className="border border-[#D6CEBC] bg-[#FAF8F4] hover:border-[#1C1917] py-2 text-xs font-medium text-[#1C1917] transition-colors cursor-pointer"
                  >
                    打開模型
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('mcq', { topicId: topic.id })}
                    className="bg-[#1C1917] hover:bg-[#D9531E] py-2 text-xs font-medium text-[#FAF8F4] transition-colors cursor-pointer"
                  >
                    刷題練習
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Editorial Footer Note */}
      <section className="border border-[#E5DEC9] bg-[#F3EFE7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-semibold">
            Savoir-Faire · How To Use Direct Inquiry
          </p>
          <p className="text-xs text-[#4A433C] leading-relaxed">
            於模擬器直接點選任意受力箭嘴或曲線、於選擇題點選帶底線之物理詞彙或選項、或直接反白頁面中任何英文文句，即可展開右側私塾導師批註；所有提問紀錄會自動彙整至你的每週弱項報告。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('formulas')}
          className="shrink-0 inline-flex items-center gap-2 border border-[#1C1917] bg-white hover:bg-[#1C1917] hover:text-[#FAF8F4] px-4 py-2.5 text-xs uppercase tracking-[0.14em] font-medium text-[#1C1917] transition-colors cursor-pointer"
        >
          <span>查閱公式典藏</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
