import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AskContext, TopicId } from '../types/physics';

interface AskableProps {
  askContext: AskContext;
  onAsk: (ctx: AskContext) => void;
  children: React.ReactNode;
  className?: string;
  inline?: boolean;
  showBadge?: boolean;
  titleHint?: string;
}

export const Askable: React.FC<AskableProps> = ({
  askContext,
  onAsk,
  children,
  className = '',
  inline = false,
  showBadge = false,
  titleHint = '點選查閱導師批註',
}) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAsk(askContext);
  };

  if (inline) {
    return (
      <button
        type="button"
        data-askable="true"
        onClick={handleClick}
        title={titleHint}
        className={`group inline-flex items-baseline gap-0.5 border-b border-[#D9531E]/60 px-0.5 text-[#1C1917] hover:bg-[#FBF4EE] hover:border-[#D9531E] hover:text-[#B84214] transition-colors cursor-pointer ${className}`}
      >
        <span>{children}</span>
        <ArrowUpRight className="w-3 h-3 text-[#D9531E] self-center opacity-75 group-hover:opacity-100 shrink-0" />
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-askable="true"
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAsk(askContext);
        }
      }}
      title={titleHint}
      className={`group relative cursor-pointer transition-colors ${className}`}
    >
      {children}
      {showBadge && (
        <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-0.5 text-[10px] uppercase tracking-[0.14em] font-medium text-[#8C857B] group-hover:text-[#D9531E] transition-colors">
          Ask
          <ArrowUpRight className="w-3 h-3" />
        </span>
      )}
    </div>
  );
};

interface TextSelectionAskPopoverProps {
  activeTopicId: TopicId;
  onAsk: (ctx: AskContext) => void;
}

/**
 * Lets the student highlight ANY phrase/sentence anywhere on the page
 * and immediately click a crisp editorial popover to consult the tutor.
 */
export const TextSelectionAskPopover: React.FC<TextSelectionAskPopoverProps> = ({
  activeTopicId,
  onAsk,
}) => {
  const [selectionState, setSelectionState] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-selection-popover="true"]')) return;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) {
        setSelectionState(null);
        return;
      }

      window.setTimeout(() => {
        const sel = window.getSelection();
        const selectedText = sel?.toString().trim() ?? '';
        if (selectedText.length >= 2 && selectedText.length <= 260 && sel && sel.rangeCount > 0) {
          const rect = sel.getRangeAt(0).getBoundingClientRect();
          if (rect.width > 0 || rect.height > 0) {
            setSelectionState({
              text: selectedText,
              x: Math.min(window.innerWidth - 180, Math.max(16, rect.left + rect.width / 2 - 74)),
              y: Math.max(12, rect.top - 42),
            });
            return;
          }
        }
        setSelectionState(null);
      }, 15);
    };

    const handleScrollOrKey = () => setSelectionState(null);

    document.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('scroll', handleScrollOrKey, true);
    document.addEventListener('keydown', handleScrollOrKey);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('scroll', handleScrollOrKey, true);
      document.removeEventListener('keydown', handleScrollOrKey);
    };
  }, []);

  if (!selectionState) return null;

  return (
    <div
      data-selection-popover="true"
      style={{
        position: 'fixed',
        left: `${selectionState.x}px`,
        top: `${selectionState.y}px`,
        zIndex: 80,
      }}
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          const text = selectionState.text;
          setSelectionState(null);
          window.getSelection()?.removeAllRanges();
          onAsk({
            id: `sel-${Date.now()}`,
            topicId: activeTopicId,
            title: text.length > 42 ? `${text.slice(0, 42)}…` : text,
            snippet: text,
            sourceType: 'selection',
            extraContext: `學生喺頁面上直接反白選取咗呢段文字，希望用白話解釋並講清楚 Edexcel IAL 考試點考。`,
          });
        }}
        className="flex items-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] text-[#FAF8F4] px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] font-medium border border-[#1C1917] transition-colors cursor-pointer"
      >
        <span>詢問導師</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
