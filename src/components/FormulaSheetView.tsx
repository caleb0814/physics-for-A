import React, { useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { AskContext, TopicId } from '../types/physics';
import { FORMULA_SHEET, TOPICS, TOPIC_MAP } from '../data/syllabus';
import { Askable } from './Askable';

interface FormulaSheetViewProps {
  onAsk: (ctx: AskContext) => void;
}

export const FormulaSheetView: React.FC<FormulaSheetViewProps> = ({ onAsk }) => {
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = FORMULA_SHEET.filter((item) => {
    const matchesTopic = selectedTopic === 'all' || item.topicId === selectedTopic;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.nameEn.toLowerCase().includes(q) ||
      item.nameZh.toLowerCase().includes(q) ||
      item.formula.toLowerCase().includes(q) ||
      item.examNote.toLowerCase().includes(q);
    return matchesTopic && matchesQuery;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9531E] font-medium">
            Compendium · WPH11 / WPH12 / WPH13
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#1C1917] mt-1">
            物理公式典藏與考試伏位
          </h1>
          <p className="mt-2 text-sm text-[#6B6359]">
            點選任何公式卡，導師會即刻拆解每個符號推導與 Edexcel Mark Scheme 常見扣分點。
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#8C857B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋公式（Stokes, Young, SUVAT）"
            className="w-full border-b border-[#CFC5AE] bg-transparent pl-9 pr-3 py-2 text-xs text-[#1C1917] placeholder:text-[#9A9287] focus:border-[#D9531E] focus:outline-none"
          />
        </div>
      </div>

      {/* Topic Filter Strip */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedTopic('all')}
          className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
            selectedTopic === 'all'
              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
              : 'border-[#E5DEC9] bg-white text-[#57534E] hover:border-[#1C1917]'
          }`}
        >
          全部公式 ({FORMULA_SHEET.length})
        </button>
        {TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedTopic(t.id)}
            className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
              selectedTopic === t.id
                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                : 'border-[#E5DEC9] bg-white text-[#57534E] hover:border-[#1C1917]'
            }`}
          >
            {t.unit} · {t.shortName}
          </button>
        ))}
      </div>

      {/* Editorial 2-Column Formula Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((f) => {
          const topic = TOPIC_MAP[f.topicId];
          return (
            <Askable
              key={f.id}
              onAsk={onAsk}
              askContext={{
                id: f.id,
                topicId: f.topicId,
                title: `${f.nameEn} (${f.nameZh})`,
                snippet: f.formula,
                sourceType: 'formula',
                conceptKey: f.conceptKey,
                extraContext: `變量：${f.variables}。考試貼士：${f.examNote}`,
              }}
              className="border border-[#E5DEC9] bg-white p-6 hover:border-[#D9531E] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#8C857B]">
                    <span className="font-semibold text-[#D9531E]">{f.unit}</span>
                    <span>·</span>
                    <span>{topic?.nameZh}</span>
                  </div>
                  <h3 className="font-editorial text-xl font-semibold text-[#1C1917] mt-1">
                    {f.nameEn}
                  </h3>
                  <p className="text-xs text-[#6B6359]">{f.nameZh}</p>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${
                      f.givenInExam
                        ? 'border-[#2D5A43]/30 bg-[#2D5A43]/5 text-[#2D5A43]'
                        : 'border-[#9A7228]/35 bg-[#9A7228]/5 text-[#8A611C]'
                    }`}
                  >
                    {f.givenInExam ? '試卷附頁提供' : '須熟記規則'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] uppercase tracking-[0.14em] text-[#8C857B] group-hover:text-[#D9531E] transition-colors">
                    Ask
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>

              <div className="mt-4 border-y border-[#E5DEC9] bg-[#FAF8F4] px-4 py-3 font-mono text-sm font-medium text-[#1C1917] overflow-x-auto">
                {f.formula}
              </div>

              <p className="mt-3.5 text-xs text-[#57534E] leading-relaxed">
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mr-2">
                  Notation
                </span>
                {f.variables}
              </p>

              <div className="mt-3 border-l-2 border-[#D9531E] pl-3 py-0.5 text-xs text-[#4A433C] leading-relaxed">
                <span className="font-semibold text-[#B84214] mr-1">考試注意：</span>
                {f.examNote}
              </div>
            </Askable>
          );
        })}
      </div>
    </div>
  );
};
