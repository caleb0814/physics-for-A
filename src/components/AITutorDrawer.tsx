import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  KeyRound,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AskContext, TutorMessage, UserSettings } from '../types/physics';
import { TOPIC_MAP } from '../data/syllabus';

interface AITutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeContext: AskContext | null;
  messages: TutorMessage[];
  isLoading: boolean;
  errorNote: string | null;
  settings: UserSettings;
  onSendMessage: (text: string) => void;
  onClearHistory: () => void;
  onOpenSettings: () => void;
}

function renderFormattedText(content: string): React.ReactNode {
  const lines = content.split('\n');

  const renderInline = (text: string, keyPrefix: string) => {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return tokens.map((tok, idx) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#1C1917]">
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code
            key={`${keyPrefix}-c-${idx}`}
            className="bg-[#F3EFE7] border border-[#E5DEC9] px-1.5 py-0.5 text-[11.5px] font-mono text-[#B84214]"
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{tok}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed text-[#3D3833]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${i}`} className="h-0.5" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={`h-${i}`} className="font-editorial text-base font-semibold text-[#1C1917] pt-1">
              {renderInline(trimmed.slice(4), `h-${i}`)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={`h2-${i}`} className="font-editorial text-lg font-semibold text-[#1C1917] pt-1">
              {renderInline(trimmed.slice(3), `h2-${i}`)}
            </h3>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <div
              key={`q-${i}`}
              className="border-l-2 border-[#D9531E] bg-[#FBF4EE] px-3 py-2 text-xs text-[#4A433C]"
            >
              {renderInline(trimmed.slice(2), `q-${i}`)}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={`li-${i}`} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1 w-1 rounded-full bg-[#D9531E] shrink-0" />
              <div>{renderInline(trimmed.replace(/^[-*•]\s+/, ''), `li-${i}`)}</div>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={`ol-${i}`} className="flex items-start gap-2 pl-1">
                <span className="font-mono text-xs font-medium text-[#D9531E] mt-0.5 shrink-0">
                  {match[1]}
                </span>
                <div>{renderInline(match[2], `ol-${i}`)}</div>
              </div>
            );
          }
        }
        return <p key={`p-${i}`}>{renderInline(trimmed, `p-${i}`)}</p>;
      })}
    </div>
  );
}

export const AITutorDrawer: React.FC<AITutorDrawerProps> = ({
  isOpen,
  onClose,
  activeContext,
  messages,
  isLoading,
  errorNote,
  settings,
  onSendMessage,
  onClearHistory,
  onOpenSettings,
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const hasApiKey = Boolean(settings.geminiApiKey.trim());
  const topicMeta = activeContext ? TOPIC_MAP[activeContext.topicId] : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    onSendMessage(trimmed);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[#E5DEC9] bg-[#FAF8F4]">
      {/* Thin Signature Top Accent */}
      <div className="h-[2px] w-full bg-[#D9531E]" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E5DEC9] px-5 py-4 bg-white">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-medium">
            Private Consultation
          </p>
          <div className="flex items-center gap-2.5 mt-0.5">
            <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">物理私塾導師</h2>
            <span className="border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#6B6359]">
              {hasApiKey ? settings.geminiModel : 'Archival Mode'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              title="清除對話紀錄"
              className="p-2 text-[#8C857B] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="關閉導師面板"
            className="p-2 text-[#8C857B] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Clicked Context Banner */}
      {activeContext && (
        <div className="border-b border-[#E5DEC9] bg-[#F3EFE7] px-5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#B84214]">
              Selected Excerpt
            </span>
            {topicMeta && (
              <span className="text-[10px] uppercase tracking-[0.12em] text-[#6B6359]">
                {topicMeta.unit} · {topicMeta.shortName}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-semibold text-[#1C1917] line-clamp-1">
            {activeContext.title}
          </p>
          {activeContext.extraContext && (
            <p className="mt-0.5 text-[11px] text-[#6B6359] line-clamp-2">
              {activeContext.extraContext}
            </p>
          )}
        </div>
      )}

      {/* Subtle Gemini Key Strip */}
      {!hasApiKey && (
        <div className="flex items-center justify-between gap-2 border-b border-[#E5DEC9] bg-white px-5 py-2 text-[11px] text-[#6B6359]">
          <span>免 Key 本地物理引擎運行中</span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D9531E] hover:text-[#B84214] transition-colors shrink-0 cursor-pointer"
          >
            <KeyRound className="w-3 h-3" />
            接入 Gemini API
          </button>
        </div>
      )}

      {errorNote && (
        <div className="mx-5 mt-3 border-l-2 border-[#9A7228] bg-[#FBF6EC] px-3 py-2 text-[11px] text-[#6E501A]">
          {errorNote}
        </div>
      )}

      {/* Chat Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {messages.length === 0 ? (
          <div className="py-6 space-y-6">
            <div className="border-b border-[#E5DEC9] pb-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#8C857B]">
                Direct Annotation
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#1C1917] mt-1">
                按一下唔明嘅地方，即刻為你拆解。
              </h3>
              <p className="mt-2 text-xs text-[#6B6359] leading-relaxed">
                點選頁面上任何物理公式、向量箭嘴、模擬數值或試題選項，亦可直接反白任何英文句子，導師會以 Edexcel IAL Mark Scheme 準則即席回應。
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C857B]">
                高頻考點示範提問
              </p>
              {[
                '點解斜面下滑力係 mg sinθ 而唔係 mg cosθ？',
                "Stokes' Law 終端速度點樣受溫度影響？",
                'Young Modulus 條題目直徑變 2 倍點解伸長量係 1/4？',
                'v-t graph 嘅斜率同面積分別代表咩？',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onSendMessage(sample)}
                  className="flex w-full items-center justify-between border border-[#E5DEC9] bg-white px-3.5 py-2.5 text-xs text-[#1C1917] hover:border-[#D9531E] hover:bg-[#FBF4EE] transition-colors text-left cursor-pointer"
                >
                  <span>{sample}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#8C857B] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#8C857B]">
                <span>{msg.role === 'user' ? 'Student' : 'Tutor'}</span>
                {msg.role === 'assistant' && msg.mode && (
                  <span>{msg.mode === 'gemini' ? 'Gemini' : 'Archival'}</span>
                )}
              </div>

              <div
                className={
                  msg.role === 'user'
                    ? 'border-l-2 border-[#1C1917] bg-[#F3EFE7] px-3.5 py-2.5 text-[13px] text-[#1C1917]'
                    : 'border border-[#E5DEC9] bg-white px-4 py-3.5'
                }
              >
                {msg.role === 'user' ? (
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  renderFormattedText(msg.content)
                )}
              </div>

              {msg.role === 'assistant' && msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {msg.quickReplies.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      disabled={isLoading}
                      onClick={() => onSendMessage(qr)}
                      className="inline-flex items-center gap-1 border border-[#D6CEBC] bg-[#FAF8F4] px-2.5 py-1 text-[11px] text-[#57534E] hover:border-[#D9531E] hover:text-[#B84214] hover:bg-[#FBF4EE] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>{qr}</span>
                      <ArrowUpRight className="w-2.5 h-2.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="border border-[#E5DEC9] bg-white px-4 py-3 text-xs text-[#6B6359]">
            導師正在整理詳解…
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="border-t border-[#E5DEC9] bg-white p-4">
        <div className="flex items-center gap-2 border-b border-[#CFC5AE] pb-1.5 focus-within:border-[#D9531E] transition-colors">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="繼續追問（例如：點解呢步要乘 sinθ？）"
            className="flex-1 bg-transparent py-1 text-xs text-[#1C1917] placeholder:text-[#9A9287] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="flex h-7 w-7 items-center justify-center bg-[#1C1917] text-[#FAF8F4] hover:bg-[#D9531E] disabled:opacity-30 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
