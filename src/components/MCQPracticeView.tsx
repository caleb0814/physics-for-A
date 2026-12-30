import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  AskContext,
  AttemptRecord,
  MCQQuestion,
  TopicId,
} from '../types/physics';
import { MCQ_BANK } from '../data/mcqBank';
import { TOPICS, TOPIC_MAP } from '../data/syllabus';
import { MCQDiagram } from './MCQDiagram';
import { Askable } from './Askable';

interface MCQPracticeViewProps {
  initialTopicFilter?: TopicId | 'all' | 'priority' | 'wrong';
  attempts: AttemptRecord[];
  onRecordAttempt: (record: Omit<AttemptRecord, 'id' | 'timestamp' | 'weekKey'>) => void;
  onAsk: (ctx: AskContext) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const MCQPracticeView: React.FC<MCQPracticeViewProps> = ({
  initialTopicFilter = 'all',
  attempts,
  onRecordAttempt,
  onAsk,
}) => {
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all' | 'priority' | 'wrong'>(
    initialTopicFilter
  );
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'Core' | 'Standard' | 'Challenge'>(
    'all'
  );
  const [examMode, setExamMode] = useState<'instant' | 'timed'>('instant');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setTopicFilter(initialTopicFilter);
    setCurrentIndex(0);
    setSelectedOption(null);
    setSubmitted(false);
    setQuestionStartTime(Date.now());
    setElapsedSec(0);
  }, [initialTopicFilter]);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - questionStartTime) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [questionStartTime, submitted]);

  const wrongQuestionIds = useMemo(() => {
    const latestByQ = new Map<string, boolean>();
    for (const a of attempts) {
      latestByQ.set(a.questionId, a.correct);
    }
    const set = new Set<string>();
    latestByQ.forEach((isCorrect, qid) => {
      if (!isCorrect) set.add(qid);
    });
    return set;
  }, [attempts]);

  const filteredQuestions: MCQQuestion[] = useMemo(() => {
    return MCQ_BANK.filter((q) => {
      if (topicFilter === 'priority') {
        if (!TOPIC_MAP[q.topicId]?.priorityWeak) return false;
      } else if (topicFilter === 'wrong') {
        if (!wrongQuestionIds.has(q.id)) return false;
      } else if (topicFilter !== 'all') {
        if (q.topicId !== topicFilter) return false;
      }
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [topicFilter, difficultyFilter, wrongQuestionIds]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const question = filteredQuestions[safeIndex];

  const handleSelectFilter = (next: TopicId | 'all' | 'priority' | 'wrong') => {
    setTopicFilter(next);
    setCurrentIndex(0);
    setSelectedOption(null);
    setSubmitted(false);
    setQuestionStartTime(Date.now());
    setElapsedSec(0);
  };

  const goToQuestion = (idx: number) => {
    setCurrentIndex(idx);
    setSelectedOption(null);
    setSubmitted(false);
    setQuestionStartTime(Date.now());
    setElapsedSec(0);
  };

  const handleChooseOption = (optIdx: number) => {
    if (submitted) return;
    setSelectedOption(optIdx);
    if (examMode === 'instant') {
      finalizeAnswer(optIdx);
    }
  };

  const finalizeAnswer = (optIdx: number) => {
    if (!question || submitted) return;
    const timeSpentSec = Math.max(3, Math.round((Date.now() - questionStartTime) / 1000));
    setSubmitted(true);
    onRecordAttempt({
      questionId: question.id,
      topicId: question.topicId,
      subtopic: question.subtopic,
      skillTag: question.skillTag,
      selectedIndex: optIdx,
      correct: optIdx === question.correctIndex,
      timeSpentSec,
    });
  };

  const renderInteractiveStem = (q: MCQQuestion) => {
    if (!q.clickableTerms || q.clickableTerms.length === 0) {
      return <span>{q.stem}</span>;
    }

    const sorted = [...q.clickableTerms].sort((a, b) => b.label.length - a.label.length);
    const escaped = sorted.map((t) => t.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = q.stem.split(regex);

    return parts.map((part, i) => {
      const matched = sorted.find((t) => t.label.toLowerCase() === part.toLowerCase());
      if (!matched) return <React.Fragment key={i}>{part}</React.Fragment>;
      return (
        <Askable
          key={i}
          inline
          onAsk={onAsk}
          askContext={{
            id: `${q.id}-term-${matched.conceptKey}-${i}`,
            topicId: q.topicId,
            title: `${matched.label}（題目關鍵概念）`,
            snippet: q.stem,
            sourceType: 'mcq-stem',
            conceptKey: matched.conceptKey,
            extraContext: `學生喺 ${q.paperRef}（${q.subtopic}）題目中點擊咗唔明嘅詞彙「${matched.label}」。`,
          }}
        >
          {part}
        </Askable>
      );
    });
  };

  const sessionAttemptsByQ = useMemo(() => {
    const map = new Map<string, AttemptRecord>();
    for (const a of attempts) {
      map.set(a.questionId, a);
    }
    return map;
  }, [attempts]);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9531E] font-semibold">
            Examination Archive · {MCQ_BANK.length} Multiple Choice Papers
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#1C1917] mt-1">
            Past Paper MCQ 實戰演練
          </h1>
          <p className="mt-2 text-sm text-[#6B6359]">
            題幹中附有橙色細底線的物理詞彙、試卷圖表、各選項及每一步詳解皆可直接點擊詢問導師。
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="inline-flex border border-[#D6CEBC] bg-white shrink-0 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setExamMode('instant')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              examMode === 'instant'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            即時批改
          </button>
          <button
            type="button"
            onClick={() => setExamMode('timed')}
            className={`px-3.5 py-2 text-xs font-medium border-l border-[#D6CEBC] transition-colors cursor-pointer ${
              examMode === 'timed'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            確認提交模式
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="border border-[#E5DEC9] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#8C857B] mr-2">Topic</span>
          <button
            type="button"
            onClick={() => handleSelectFilter('all')}
            className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
              topicFilter === 'all'
                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                : 'border-[#E5DEC9] bg-[#FAF8F4] text-[#57534E] hover:border-[#1C1917]'
            }`}
          >
            全部 ({MCQ_BANK.length})
          </button>
          <button
            type="button"
            onClick={() => handleSelectFilter('priority')}
            className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
              topicFilter === 'priority'
                ? 'border-[#D9531E] bg-[#D9531E] text-white'
                : 'border-[#D9531E]/40 bg-[#FBF4EE] text-[#B84214] hover:border-[#D9531E]'
            }`}
          >
            三大重點弱項
          </button>
          <button
            type="button"
            onClick={() => handleSelectFilter('wrong')}
            className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
              topicFilter === 'wrong'
                ? 'border-[#9B2C2C] bg-[#9B2C2C] text-white'
                : 'border-[#9B2C2C]/35 bg-[#FDF6F6] text-[#9B2C2C] hover:border-[#9B2C2C]'
            }`}
          >
            錯題本 ({wrongQuestionIds.size})
          </button>
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectFilter(t.id)}
              className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
                topicFilter === t.id
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                  : 'border-[#E5DEC9] bg-[#FAF8F4] text-[#57534E] hover:border-[#1C1917]'
              }`}
            >
              {t.unit} · {t.shortName}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E5DEC9]">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[#8C857B]">Level</span>
            {(['all', 'Core', 'Standard', 'Challenge'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDifficultyFilter(d);
                  setCurrentIndex(0);
                  setSelectedOption(null);
                  setSubmitted(false);
                  setQuestionStartTime(Date.now());
                  setElapsedSec(0);
                }}
                className={`px-2.5 py-0.5 text-xs transition-colors cursor-pointer ${
                  difficultyFilter === d
                    ? 'text-[#D9531E] font-semibold border-b border-[#D9531E]'
                    : 'text-[#6B6359] hover:text-[#1C1917]'
                }`}
              >
                {d === 'all' ? '全部' : d}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#6B6359] font-mono">
            {filteredQuestions.length} Questions
          </span>
        </div>
      </div>

      {/* Empty State */}
      {!question ? (
        <div className="border border-[#E5DEC9] bg-white p-14 text-center space-y-3">
          <h3 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            {topicFilter === 'wrong' ? '錯題本已全數清空' : '此篩選暫無題目'}
          </h3>
          <p className="text-xs text-[#6B6359]">
            {topicFilter === 'wrong'
              ? '暫無尚未修正的錯題，可以切換至其他課題繼續演練。'
              : '請嘗試切換難度或檢視全部題目。'}
          </p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('all');
              setDifficultyFilter('all');
            }}
            className="mt-2 bg-[#1C1917] hover:bg-[#D9531E] px-5 py-2 text-xs uppercase tracking-[0.14em] text-[#FAF8F4] transition-colors cursor-pointer"
          >
            檢視全部題目
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Main Exam Paper Sheet */}
          <div className="xl:col-span-9">
            <div className="border border-[#E5DEC9] bg-white p-6 md:p-9 space-y-6">
              {/* Meta Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5DEC9]">
                <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                  <span className="font-mono font-semibold text-[#D9531E]">
                    NO. {String(safeIndex + 1).padStart(2, '0')} / {String(filteredQuestions.length).padStart(2, '0')}
                  </span>
                  <span className="text-[#CFC5AE]">|</span>
                  <span className="text-[#1C1917] font-medium">{question.paperRef}</span>
                  <span className="text-[#CFC5AE]">|</span>
                  <span className="text-[#6B6359]">
                    {TOPIC_MAP[question.topicId]?.nameZh} · {question.subtopic}
                  </span>
                  <span className="border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#57534E]">
                    {question.difficulty}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                    {question.skillTag}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6B6359]">
                    <Clock className="w-3.5 h-3.5 text-[#8C857B]" />
                    {elapsedSec}s
                  </span>
                  <button
                    type="button"
                    data-askable="true"
                    onClick={() =>
                      onAsk({
                        id: `${question.id}-stem-help`,
                        topicId: question.topicId,
                        title: `解題提示：${question.subtopic}`,
                        snippet: question.stem,
                        sourceType: 'mcq-stem',
                        conceptKey: question.clickableTerms[0]?.conceptKey,
                        extraContext: submitted
                          ? `學生已經作答（選咗 ${selectedOption !== null ? OPTION_LETTERS[selectedOption] : '未選'}，正確答案係 ${OPTION_LETTERS[question.correctIndex]}），想更深入理解整題思路。`
                          : '學生未作答，想先要一個引導提示（唔好直接劇透最終選項字母，先提示用咩公式同拆題方向）。',
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#D9531E] hover:text-[#B84214] transition-colors cursor-pointer"
                  >
                    <span>請求解題提示</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stem */}
              <div className="text-[16px] leading-relaxed text-[#1C1917] font-normal">
                {renderInteractiveStem(question)}
              </div>

              {/* Diagram */}
              {question.diagram && (
                <MCQDiagram
                  spec={question.diagram}
                  topicId={question.topicId}
                  onAsk={onAsk}
                />
              )}

              {/* Options A-D */}
              <div className="space-y-2.5">
                {question.options.map((optText, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === question.correctIndex;

                  let cardStyle = 'border-[#E5DEC9] bg-[#FAF8F4]/60 hover:border-[#1C1917] hover:bg-white';
                  if (!submitted && isSelected) {
                    cardStyle = 'border-[#1C1917] bg-[#F3EFE7]';
                  } else if (submitted && isCorrect) {
                    cardStyle = 'border-[#2D5A43] bg-[#F3F8F5]';
                  } else if (submitted && isSelected && !isCorrect) {
                    cardStyle = 'border-[#9B2C2C] bg-[#FDF6F6]';
                  }

                  return (
                    <div key={idx} className={`border p-4 transition-colors ${cardStyle}`}>
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handleChooseOption(idx)}
                          disabled={submitted}
                          className="flex flex-1 items-start gap-3.5 text-left cursor-pointer disabled:cursor-default"
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-mono font-semibold ${
                              submitted && isCorrect
                                ? 'border-[#2D5A43] bg-[#2D5A43] text-white'
                                : submitted && isSelected && !isCorrect
                                  ? 'border-[#9B2C2C] bg-[#9B2C2C] text-white'
                                  : isSelected
                                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                                    : 'border-[#D6CEBC] bg-white text-[#1C1917]'
                            }`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <div className="pt-0.5 space-y-1.5 flex-1">
                            <p className="text-sm text-[#1C1917]">{optText}</p>
                            {submitted && (
                              <p
                                className={`text-xs leading-relaxed ${
                                  isCorrect ? 'text-[#2D5A43]' : 'text-[#6B6359]'
                                }`}
                              >
                                {question.distractorNotes[idx]}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          {submitted && isCorrect && <Check className="w-4 h-4 text-[#2D5A43]" />}
                          {submitted && isSelected && !isCorrect && (
                            <X className="w-4 h-4 text-[#9B2C2C]" />
                          )}
                          {submitted && (
                            <button
                              type="button"
                              data-askable="true"
                              onClick={() =>
                                onAsk({
                                  id: `${question.id}-opt-${idx}`,
                                  topicId: question.topicId,
                                  title: `點解選項 ${OPTION_LETTERS[idx]} ${isCorrect ? '係正確' : '係錯'}？`,
                                  snippet: `選項 ${OPTION_LETTERS[idx]}: ${optText}`,
                                  sourceType: 'mcq-option',
                                  conceptKey: question.clickableTerms[0]?.conceptKey,
                                  extraContext: `題目：${question.stem} | 選項 ${OPTION_LETTERS[idx]} (${optText}) 嘅解析：${question.distractorNotes[idx]}。學生想再詳細問清楚點解會咁。`,
                                })
                              }
                              className="inline-flex items-center gap-0.5 border border-[#D6CEBC] bg-white px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-[#57534E] hover:border-[#D9531E] hover:text-[#D9531E] transition-colors cursor-pointer"
                            >
                              <span>Ask</span>
                              <ArrowUpRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {examMode === 'timed' && !submitted && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={() => selectedOption !== null && finalizeAnswer(selectedOption)}
                    className="bg-[#1C1917] hover:bg-[#D9531E] disabled:opacity-35 px-6 py-2.5 text-xs uppercase tracking-[0.14em] font-medium text-[#FAF8F4] transition-colors cursor-pointer"
                  >
                    確認提交答案
                  </button>
                </div>
              )}

              {/* Solution Panel */}
              {submitted && (
                <div className="border-t-2 border-[#1C1917] bg-[#FAF8F4] p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-1 text-xs font-medium border ${
                          selectedOption === question.correctIndex
                            ? 'border-[#2D5A43] bg-[#2D5A43] text-white'
                            : 'border-[#9B2C2C] bg-[#9B2C2C] text-white'
                        }`}
                      >
                        {selectedOption === question.correctIndex
                          ? `回答正確 · Answer ${OPTION_LETTERS[question.correctIndex]}`
                          : `正確答案為 ${OPTION_LETTERS[question.correctIndex]}`}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6B6359]">
                      點選任一步驟可請導師進一步推導
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {question.solutionSteps.map((step, sIdx) => (
                      <Askable
                        key={sIdx}
                        onAsk={onAsk}
                        showBadge
                        askContext={{
                          id: `${question.id}-step-${sIdx}`,
                          topicId: question.topicId,
                          title: `唔明第 ${sIdx + 1} 步：${step.stepTitle}`,
                          snippet: `${step.detailZh}${step.formula ? ` (${step.formula})` : ''}`,
                          sourceType: 'mcq-solution',
                          conceptKey: step.conceptKey ?? question.clickableTerms[0]?.conceptKey,
                          extraContext: `來自題目 ${question.paperRef} (${question.subtopic})。學生睇到解題第 ${sIdx + 1} 步唔明點樣推導出嚟。`,
                        }}
                        className="border border-[#E5DEC9] bg-white p-4 hover:border-[#D9531E]"
                      >
                        <div className="flex items-start gap-3.5 pr-12">
                          <span className="font-mono text-xs font-semibold text-[#D9531E] mt-0.5 shrink-0">
                            0{sIdx + 1}
                          </span>
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#1C1917]">{step.stepTitle}</p>
                            <p className="text-xs text-[#57534E] leading-relaxed">{step.detailZh}</p>
                            {step.formula && (
                              <code className="inline-block mt-1 bg-[#FAF8F4] border border-[#E5DEC9] px-2 py-0.5 text-[11.5px] font-mono text-[#1C1917]">
                                {step.formula}
                              </code>
                            )}
                          </div>
                        </div>
                      </Askable>
                    ))}
                  </div>

                  <div className="border-l-2 border-[#D9531E] bg-[#FBF4EE] px-4 py-3 text-xs text-[#4A433C] leading-relaxed">
                    <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#B84214] block mb-1">
                      Edexcel Mark Scheme Note
                    </span>
                    {question.markSchemeTip}
                  </div>
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-[#E5DEC9]">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => goToQuestion(safeIndex - 1)}
                  className="inline-flex items-center gap-1.5 border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  上一題
                </button>

                <div className="flex items-center gap-2">
                  {submitted && (
                    <button
                      type="button"
                      onClick={() => goToQuestion(safeIndex)}
                      className="inline-flex items-center gap-1.5 border border-[#D6CEBC] bg-[#FAF8F4] px-3.5 py-2 text-xs text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      重練
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() => goToQuestion(safeIndex + 1)}
                    className="inline-flex items-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] disabled:opacity-35 px-5 py-2 text-xs font-medium text-[#FAF8F4] transition-colors cursor-pointer"
                  >
                    下一題
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Question Index */}
          <div className="xl:col-span-3">
            <div className="border border-[#E5DEC9] bg-white p-5 space-y-4 sticky top-20">
              <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2.5">
                <h3 className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#1C1917]">
                  Question Index
                </h3>
                <span className="text-xs font-mono text-[#6B6359]">
                  {safeIndex + 1} / {filteredQuestions.length}
                </span>
              </div>

              <div className="grid grid-cols-6 xl:grid-cols-5 gap-1.5">
                {filteredQuestions.map((q, idx) => {
                  const rec = sessionAttemptsByQ.get(q.id);
                  const active = idx === safeIndex;
                  let btnClass = 'bg-[#FAF8F4] border-[#E5DEC9] text-[#57534E] hover:border-[#1C1917]';
                  if (rec) {
                    btnClass = rec.correct
                      ? 'bg-[#2D5A43]/10 border-[#2D5A43]/40 text-[#2D5A43]'
                      : 'bg-[#9B2C2C]/10 border-[#9B2C2C]/40 text-[#9B2C2C]';
                  }
                  if (active) {
                    btnClass = 'bg-[#1C1917] border-[#1C1917] text-[#FAF8F4] font-semibold';
                  }
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goToQuestion(idx)}
                      className={`h-8 border text-xs font-mono transition-colors cursor-pointer ${btnClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E5DEC9] flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-[#2D5A43]" />
                  正確
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-[#9B2C2C]" />
                  錯誤
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 border border-[#CFC5AE] bg-[#FAF8F4]" />
                  未答
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
