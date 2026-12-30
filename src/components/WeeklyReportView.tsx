import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Database,
  RefreshCw,
} from 'lucide-react';
import { AskContext, TopicId, UserSettings } from '../types/physics';
import { WeeklyDiagnosticReport } from '../services/analytics';
import { generateWeeklyAICoachSummary } from '../services/aiTutor';
import { TOPIC_MAP } from '../data/syllabus';
import { NavTab } from './DashboardView';

interface WeeklyReportViewProps {
  reportAllTime: WeeklyDiagnosticReport;
  reportThisWeek: WeeklyDiagnosticReport;
  settings: UserSettings;
  onNavigate: (tab: NavTab, options?: { topicId?: TopicId; labId?: string }) => void;
  onAsk: (ctx: AskContext) => void;
  onLoadDemoData: () => void;
}

export const WeeklyReportView: React.FC<WeeklyReportViewProps> = ({
  reportAllTime,
  reportThisWeek,
  settings,
  onNavigate,
  onAsk,
  onLoadDemoData,
}) => {
  const [scope, setScope] = useState<'week' | 'all'>('all');
  const [aiCoachText, setAiCoachText] = useState<string | null>(null);
  const [aiCoachMode, setAiCoachMode] = useState<'gemini' | 'local' | null>(null);
  const [generatingCoach, setGeneratingCoach] = useState(false);

  const report = scope === 'week' ? reportThisWeek : reportAllTime;

  const labForTopic: Record<TopicId, string> = {
    'kinematics-dynamics': 'projectile',
    'forces-moments-energy': 'inclined-moments',
    materials: 'materials-fluids',
    'waves-quantum': 'waves-quantum',
    electricity: 'circuits-emf',
    'practical-skills': 'materials-fluids',
  };

  const handleGenerateAICoach = async () => {
    setGeneratingCoach(true);
    try {
      const promptSummary = [
        `週次：${report.currentWeekKey}，距離五月考試：${report.daysToExam} 日（目標 Grade ${settings.targetGrade}）`,
        `本週做題：${report.totalAttemptsThisWeek} 題（正確率 ${report.overallAccuracyThisWeek}%）；累計：${report.totalAttemptsAllTime} 題（${report.overallAccuracyAllTime}%）`,
        `各課題表現：${report.topicStats
          .map(
            (t) =>
              `${t.nameEn}(${t.accuracy >= 0 ? `${t.accuracy}%` : '未測'}, 做咗${t.attempts}題, 疑問點擊${t.confusionClicks}次, 弱項指數${t.weaknessScore})`
          )
          .join('；')}`,
        `最常點擊唔明概念：${
          report.confusionHotspots.map((h) => `${h.title}(${h.count}次)`).join('、') || '暫無'
        }`,
      ].join('\n');

      const res = await generateWeeklyAICoachSummary({
        reportSummaryText: promptSummary,
        settings,
      });
      setAiCoachText(res.mode === 'gemini' ? res.text : report.localDiagnosisSummary);
      setAiCoachMode(res.mode);
    } finally {
      setGeneratingCoach(false);
    }
  };

  const displaySummary = aiCoachText ?? report.localDiagnosisSummary;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9531E] font-semibold">
            Weekly Diagnostic Dossier · {report.currentWeekKey}
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#1C1917] mt-1">
            每週弱項診斷報告
          </h1>
          <p className="mt-2 text-sm text-[#6B6359]">
            綜合答題正確率、耗時與疑問點擊熱點，精準鎖定今個星期最優先補救的課題與概念。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex border border-[#D6CEBC] bg-white">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                scope === 'all' ? 'bg-[#1C1917] text-[#FAF8F4]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              累計檔案
            </button>
            <button
              type="button"
              onClick={() => setScope('week')}
              className={`px-3.5 py-2 text-xs font-medium border-l border-[#D6CEBC] transition-colors cursor-pointer ${
                scope === 'week' ? 'bg-[#1C1917] text-[#FAF8F4]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              本週 ({report.currentWeekKey})
            </button>
          </div>

          {reportAllTime.totalAttemptsAllTime === 0 && (
            <button
              type="button"
              onClick={onLoadDemoData}
              className="inline-flex items-center gap-1.5 border border-[#D9531E] bg-[#FBF4EE] px-3.5 py-2 text-xs font-medium text-[#B84214] hover:bg-[#D9531E] hover:text-white transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              載入 3 週示範數據
            </button>
          )}
        </div>
      </div>

      {/* Editorial Coach Narrative */}
      <section className="border border-[#E5DEC9] bg-white p-6 md:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-semibold">
              Tutor Assessment
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] mt-0.5">
              本週學習總評與衝刺方略
            </h2>
          </div>

          <button
            type="button"
            disabled={generatingCoach}
            onClick={handleGenerateAICoach}
            className="inline-flex items-center gap-1.5 border border-[#1C1917] bg-white hover:bg-[#1C1917] hover:text-[#FAF8F4] px-4 py-2 text-xs uppercase tracking-[0.12em] font-medium text-[#1C1917] transition-colors cursor-pointer disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generatingCoach ? 'animate-spin' : ''}`} />
            {settings.geminiApiKey.trim() ? '由 Gemini 更新建議' : '刷新診斷'}
          </button>
        </div>

        <div className="border-l-2 border-[#D9531E] pl-5 py-1 text-sm text-[#3D3833] leading-relaxed whitespace-pre-line">
          {displaySummary.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
            seg.startsWith('**') && seg.endsWith('**') ? (
              <strong key={i} className="font-semibold text-[#1C1917]">
                {seg.slice(2, -2)}
              </strong>
            ) : (
              <React.Fragment key={i}>{seg}</React.Fragment>
            )
          )}
        </div>
        {aiCoachMode && (
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#8C857B]">
            Source: {aiCoachMode === 'gemini' ? 'Gemini Coach' : 'Diagnostic Engine'}
          </p>
        )}
      </section>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topic Weakness Table */}
        <div className="lg:col-span-7 border border-[#E5DEC9] bg-white p-6 space-y-5">
          <div className="border-b border-[#E5DEC9] pb-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Topic Exposure</p>
            <h3 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              六大課題弱項排序
            </h3>
          </div>

          <div className="divide-y divide-[#E5DEC9]">
            {[...report.topicStats]
              .sort((a, b) => b.weaknessScore - a.weaknessScore)
              .map((t) => {
                const statusBadge =
                  t.status === 'urgent'
                    ? { label: '急需補救', cls: 'border-[#9B2C2C]/40 bg-[#FDF6F6] text-[#9B2C2C]' }
                    : t.status === 'needs-work'
                      ? { label: '尚待鞏固', cls: 'border-[#9A7228]/40 bg-[#FBF6EC] text-[#8A611C]' }
                      : t.status === 'on-track'
                        ? { label: '進度理想', cls: 'border-[#2D5A43]/40 bg-[#F3F8F5] text-[#2D5A43]' }
                        : { label: '尚未測驗', cls: 'border-[#D6CEBC] bg-[#FAF8F4] text-[#6B6359]' };

                const barColor =
                  t.weaknessScore >= 65
                    ? 'bg-[#9B2C2C]'
                    : t.weaknessScore >= 40
                      ? 'bg-[#D9531E]'
                      : 'bg-[#2D5A43]';

                return (
                  <div key={t.topicId} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9531E] font-semibold">
                          {t.unit}
                        </span>
                        <span className="text-sm font-semibold text-[#1C1917]">{t.nameZh}</span>
                        <span className="text-xs text-[#8C857B] hidden sm:inline">({t.nameEn})</span>
                      </div>
                      <span className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${statusBadge.cls}`}>
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="h-1.5 w-full bg-[#EFECE3]">
                      <div
                        className={`h-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${Math.max(6, t.weaknessScore)}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6359]">
                      <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                        <span>
                          正確率：{t.accuracy >= 0 ? `${t.accuracy}% (${t.correct}/${t.attempts})` : '—'}
                        </span>
                        <span>疑問：{t.confusionClicks}</span>
                        {t.avgTimeSec > 0 && <span>均速：{t.avgTimeSec}s</span>}
                      </div>

                      <div className="flex items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => onNavigate('labs', { labId: labForTopic[t.topicId] })}
                          className="text-[#57534E] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                        >
                          開模型
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('mcq', { topicId: t.topicId })}
                          className="text-[#D9531E] hover:text-[#B84214] font-medium underline underline-offset-4 cursor-pointer"
                        >
                          針對刷題
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Right Column: Trend + Confusion Hotspots */}
        <div className="lg:col-span-5 space-y-6">
          {/* Archival SVG Weekly Trend Chart */}
          <div className="border border-[#E5DEC9] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Progression</p>
                <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                  每週正確率趨勢
                </h3>
              </div>
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#2D5A43] font-medium">
                Target 80%
              </span>
            </div>

            <svg viewBox="0 0 360 180" className="w-full h-44 bg-[#FCFBF8] border border-[#E5DEC9]">
              {[0, 25, 50, 75, 100].map((val) => {
                const y = 142 - val * 1.12;
                return (
                  <g key={val}>
                    <line
                      x1={40}
                      y1={y}
                      x2={342}
                      y2={y}
                      stroke="#EDE7DA"
                      strokeWidth={1}
                    />
                    <text x={33} y={y + 3} textAnchor="end" fill="#8C857B" fontSize="9" fontFamily="JetBrains Mono">
                      {val}%
                    </text>
                  </g>
                );
              })}
              {/* Grade A Target Line */}
              <line
                x1={40}
                y1={142 - 80 * 1.12}
                x2={342}
                y2={142 - 80 * 1.12}
                stroke="#2D5A43"
                strokeDasharray="4 4"
                strokeWidth={1.2}
              />
              <text x={338} y={142 - 80 * 1.12 - 4} textAnchor="end" fill="#2D5A43" fontSize="8.5">
                GRADE A (80%)
              </text>

              {(() => {
                const pts = report.weeklyTrend;
                if (pts.length === 0) return null;
                const stepX = pts.length > 1 ? 250 / (pts.length - 1) : 0;
                const coords = pts.map((p, idx) => ({
                  ...p,
                  x: pts.length === 1 ? 190 : 65 + idx * stepX,
                  y: 142 - p.accuracy * 1.12,
                }));
                const pathD = coords
                  .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
                  .join(' ');

                return (
                  <>
                    {coords.length > 1 && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#D9531E"
                        strokeWidth={2}
                      />
                    )}
                    {coords.map((c) => (
                      <g key={c.weekKey}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={4}
                          fill="#FAF8F4"
                          stroke="#D9531E"
                          strokeWidth={2}
                        />
                        <text
                          x={c.x}
                          y={c.y - 9}
                          textAnchor="middle"
                          fill="#1C1917"
                          fontSize="9.5"
                          fontWeight="600"
                          fontFamily="JetBrains Mono"
                        >
                          {c.attempts > 0 ? `${c.accuracy}%` : '—'}
                        </text>
                        <text x={c.x} y={159} textAnchor="middle" fill="#57534E" fontSize="9">
                          {c.label}
                        </text>
                        <text x={c.x} y={171} textAnchor="middle" fill="#8C857B" fontSize="8">
                          {c.attempts}題
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>

          {/* Confusion Hotspots */}
          <div className="border border-[#E5DEC9] bg-white p-6 space-y-4">
            <div className="border-b border-[#E5DEC9] pb-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9531E] font-semibold">
                Inquiry Log
              </p>
              <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                高頻點擊疑問熱點
              </h3>
            </div>

            {report.confusionHotspots.length === 0 ? (
              <p className="border border-[#E5DEC9] bg-[#FAF8F4] p-4 text-xs text-[#6B6359]">
                暫未有疑問點擊紀錄。在模擬器或試題中點選不明概念後，系統會自動在此彙整盲點。
              </p>
            ) : (
              <div className="divide-y divide-[#E5DEC9]">
                {report.confusionHotspots.map((h) => (
                  <button
                    key={`${h.topicId}-${h.title}`}
                    type="button"
                    data-askable="true"
                    onClick={() =>
                      onAsk({
                        id: `report-hot-${h.conceptKey || h.title}`,
                        topicId: h.topicId,
                        title: h.title,
                        snippet: h.title,
                        sourceType: 'report',
                        conceptKey: h.conceptKey,
                        extraContext: `呢個概念喺你嘅每週報告中已經點擊咗 ${h.count} 次「唔明」。請用最簡單嘅方式幫學生徹底搞通，再出 1 條快問快答確認！`,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[#FAF8F4] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1917] truncate">{h.title}</p>
                      <p className="text-[11px] text-[#8C857B]">
                        {TOPIC_MAP[h.topicId]?.unit} · {TOPIC_MAP[h.topicId]?.nameZh}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-[#D9531E] shrink-0">
                      ×{h.count}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Skills + Action Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 border border-[#E5DEC9] bg-white p-6 space-y-4">
          <div className="border-b border-[#E5DEC9] pb-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">Competencies</p>
            <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">解題能力維度</h3>
          </div>
          <div className="space-y-3.5">
            {report.skillStats.map((s) => (
              <div key={s.skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#1C1917]">{s.skill}</span>
                  <span className="font-mono text-[#6B6359]">
                    {s.attempts > 0 ? `${s.accuracy}% (${s.correct}/${s.attempts})` : '—'}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#EFECE3]">
                  <div
                    className={`h-full ${
                      s.attempts === 0
                        ? 'bg-[#CFC5AE]'
                        : s.accuracy < 60
                          ? 'bg-[#9B2C2C]'
                          : s.accuracy < 80
                            ? 'bg-[#D9531E]'
                            : 'bg-[#2D5A43]'
                    }`}
                    style={{ width: `${s.attempts > 0 ? Math.max(6, s.accuracy) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 border border-[#E5DEC9] bg-white p-6 space-y-4">
          <div className="border-b border-[#E5DEC9] pb-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9531E] font-semibold">
              Weekly Prescription
            </p>
            <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
              本週優先補強清單
            </h3>
          </div>

          <div className="divide-y divide-[#E5DEC9]">
            {report.actionPlan.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9531E] font-semibold">
                      {item.priority === 'High'
                        ? 'PRIORITY 01'
                        : item.priority === 'Medium'
                          ? 'PRIORITY 02'
                          : 'MAINTENANCE'}
                    </span>
                    <h4 className="text-sm font-semibold text-[#1C1917]">{item.title}</h4>
                  </div>
                  <p className="text-xs text-[#6B6359] leading-relaxed">{item.detail}</p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    item.recommendedAction === 'lab'
                      ? onNavigate('labs', { labId: labForTopic[item.targetTopicId] })
                      : onNavigate('mcq', { topicId: item.targetTopicId })
                  }
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] px-4 py-2 text-xs font-medium text-[#FAF8F4] transition-colors cursor-pointer"
                >
                  <span>{item.recommendedAction === 'lab' ? '開啟模擬器' : '即刻刷題'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
