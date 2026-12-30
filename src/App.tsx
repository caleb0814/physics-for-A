import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  MessageSquare,
  PenTool,
  Settings,
} from 'lucide-react';
import {
  AskContext,
  AttemptRecord,
  ConfusionEvent,
  TopicId,
  TutorMessage,
  UserSettings,
} from './types/physics';
import {
  buildWeeklyReport,
  createDemoProgressData,
  getISOWeekKey,
  loadAttempts,
  loadConfusions,
  loadSettings,
  saveAttempts,
  saveConfusions,
  saveSettings,
} from './services/analytics';
import { askPhysicsTutor } from './services/aiTutor';
import { DashboardView, NavTab } from './components/DashboardView';
import { VisualLabsView, LAB_LIST } from './components/VisualLabsView';
import { MCQPracticeView } from './components/MCQPracticeView';
import { WeeklyReportView } from './components/WeeklyReportView';
import { FormulaSheetView } from './components/FormulaSheetView';
import { IntroAtelierView } from './components/IntroAtelierView';
import { AITutorDrawer } from './components/AITutorDrawer';
import { SettingsModal } from './components/SettingsModal';
import { TextSelectionAskPopover } from './components/Askable';

const NAV_ITEMS: { id: NavTab; label: string; en: string }[] = [
  { id: 'dashboard', label: '總覽', en: 'Atelier' },
  { id: 'labs', label: '物理模型', en: 'Instruments' },
  { id: 'mcq', label: 'Past Paper', en: 'Papers' },
  { id: 'report', label: '每週診斷', en: 'Dossier' },
  { id: 'formulas', label: '公式典藏', en: 'Formulas' },
];

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [activeLabId, setActiveLabId] = useState<string>('studio-3d');
  const [mcqTopicFilter, setMcqTopicFilter] = useState<TopicId | 'all' | 'priority' | 'wrong'>('all');

  const [askHighlightMode, setAskHighlightMode] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [tutorOpen, setTutorOpen] = useState<boolean>(false);

  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() => loadAttempts());
  const [confusions, setConfusions] = useState<ConfusionEvent[]>(() => loadConfusions());

  const [activeAskContext, setActiveAskContext] = useState<AskContext | null>(null);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);
  const [tutorLoading, setTutorLoading] = useState<boolean>(false);
  const [tutorErrorNote, setTutorErrorNote] = useState<string | null>(null);

  const reportAllTime = useMemo(
    () => buildWeeklyReport(attempts, confusions, settings.examDate, false),
    [attempts, confusions, settings.examDate]
  );

  const reportThisWeek = useMemo(
    () => buildWeeklyReport(attempts, confusions, settings.examDate, true),
    [attempts, confusions, settings.examDate]
  );

  const currentContextTopicId: TopicId = useMemo(() => {
    if (activeTab === 'labs') {
      return LAB_LIST.find((l) => l.id === activeLabId)?.topicId ?? 'kinematics-dynamics';
    }
    if (
      activeTab === 'mcq' &&
      mcqTopicFilter !== 'all' &&
      mcqTopicFilter !== 'priority' &&
      mcqTopicFilter !== 'wrong'
    ) {
      return mcqTopicFilter;
    }
    return reportAllTime.topWeakTopics[0]?.topicId ?? 'kinematics-dynamics';
  }, [activeTab, activeLabId, mcqTopicFilter, reportAllTime]);

  const handleNavigate = (
    tab: NavTab,
    options?: { topicId?: TopicId; labId?: string; wrongOnly?: boolean }
  ) => {
    setActiveTab(tab);
    if (options?.labId) setActiveLabId(options.labId);
    if (options?.wrongOnly) {
      setMcqTopicFilter('wrong');
    } else if (options?.topicId) {
      setMcqTopicFilter(options.topicId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordAttempt = (
    record: Omit<AttemptRecord, 'id' | 'timestamp' | 'weekKey'>
  ) => {
    const entry: AttemptRecord = {
      ...record,
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      weekKey: getISOWeekKey(),
    };
    setAttempts((prev) => {
      const next = [...prev, entry];
      saveAttempts(next);
      return next;
    });
  };

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleLoadDemoData = () => {
    const demo = createDemoProgressData();
    setAttempts(demo.attempts);
    setConfusions(demo.confusions);
    saveAttempts(demo.attempts);
    saveConfusions(demo.confusions);
  };

  const handleResetAllData = () => {
    setAttempts([]);
    setConfusions([]);
    saveAttempts([]);
    saveConfusions([]);
  };

  const handleEnterFromIntro = (destination: 'dashboard' | 'labs3d' | 'mcq') => {
    setShowIntro(false);
    if (destination === 'labs3d') {
      setActiveTab('labs');
      setActiveLabId('studio-3d');
    } else if (destination === 'mcq') {
      setActiveTab('mcq');
    } else {
      setActiveTab('dashboard');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateTargetGrade = (grade: 'A' | 'B' | 'C') => {
    const next = { ...settings, targetGrade: grade };
    setSettings(next);
    saveSettings(next);
  };

  const handleAsk = async (ctx: AskContext) => {
    setActiveAskContext(ctx);
    setTutorOpen(true);
    setTutorErrorNote(null);

    const confEvent: ConfusionEvent = {
      id: `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topicId: ctx.topicId,
      conceptKey: ctx.conceptKey ?? ctx.title,
      title: ctx.title,
      sourceType: ctx.sourceType,
      timestamp: Date.now(),
      weekKey: getISOWeekKey(),
    };
    setConfusions((prev) => {
      const next = [...prev, confEvent];
      saveConfusions(next);
      return next;
    });

    const promptText = `我唔明「${ctx.title}」，可唔可以即刻用簡單易明嘅方式解釋俾我聽？`;
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: promptText,
      timestamp: Date.now(),
      contextTitle: ctx.title,
    };

    const nextHistory = [...tutorMessages, userMsg];
    setTutorMessages(nextHistory);
    setTutorLoading(true);

    try {
      const res = await askPhysicsTutor({
        userPrompt: promptText,
        context: ctx,
        history: tutorMessages,
        settings,
        isFollowUp: false,
      });

      if (res.errorNote) setTutorErrorNote(res.errorNote);
      const assistantMsg: TutorMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: Date.now(),
        mode: res.mode,
        quickReplies: res.quickReplies,
      };
      setTutorMessages([...nextHistory, assistantMsg]);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleSendFollowUp = async (text: string) => {
    setTutorErrorNote(null);
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const nextHistory = [...tutorMessages, userMsg];
    setTutorMessages(nextHistory);
    setTutorLoading(true);

    try {
      const res = await askPhysicsTutor({
        userPrompt: text,
        context: activeAskContext,
        history: tutorMessages,
        settings,
        isFollowUp: true,
      });

      if (res.errorNote) setTutorErrorNote(res.errorNote);
      const assistantMsg: TutorMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: Date.now(),
        mode: res.mode,
        quickReplies: res.quickReplies,
      };
      setTutorMessages([...nextHistory, assistantMsg]);
    } finally {
      setTutorLoading(false);
    }
  };

  if (showIntro) {
    return (
      <IntroAtelierView
        settings={settings}
        daysToExam={reportAllTime.daysToExam}
        onUpdateTargetGrade={handleUpdateTargetGrade}
        onEnterApp={handleEnterFromIntro}
      />
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#FAF8F4] text-[#1C1917] flex flex-col ${
        askHighlightMode ? 'ask-mode-active' : ''
      }`}
    >
      {/* Signature Hermès Orange Top Hairline */}
      <div className="h-[3px] w-full bg-[#D9531E]" />

      {/* Minimalist Maison Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5DEC9] bg-[#FAF8F4]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-5 h-16 flex items-center justify-between gap-4">
          {/* Editorial Brandmark */}
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-left cursor-pointer shrink-0 group"
          >
            <p className="font-editorial text-xl font-semibold tracking-[0.14em] text-[#1C1917] group-hover:text-[#D9531E] transition-colors leading-none">
              ATELIER PHYSIQUE
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[0.26em] text-[#8C857B]">
              Edexcel IAL · AS Level
            </p>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-5 text-xs tracking-[0.08em] transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1C1917] font-semibold'
                      : 'text-[#6B6359] hover:text-[#1C1917]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D9531E]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Re-open Luxury 3D Intro Exhibition */}
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="hidden sm:inline-flex items-center border border-[#E5DEC9] bg-transparent px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              序幕
            </button>

            {/* Editorial Annotation Mode Toggle */}
            <button
              type="button"
              onClick={() => setAskHighlightMode((v) => !v)}
              title="開啟後以細底線標示頁面上所有可點擊詢問的概念與元件"
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                askHighlightMode
                  ? 'border-[#D9531E] bg-[#FBF4EE] text-[#B84214]'
                  : 'border-[#D6CEBC] bg-white text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {askHighlightMode ? '批註模式：開' : '標示可問處'}
              </span>
            </button>

            {/* Open Tutor Drawer */}
            <button
              type="button"
              onClick={() => setTutorOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] px-3.5 py-1.5 text-[11px] uppercase tracking-[0.12em] font-medium text-[#FAF8F4] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>私塾導師</span>
            </button>

            {/* Settings */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="設定與 API"
              className="flex h-8 w-8 items-center justify-center border border-[#D6CEBC] bg-white text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Nav */}
        <div className="flex lg:hidden items-center gap-5 overflow-x-auto border-t border-[#E5DEC9] px-5 bg-white">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative py-2.5 text-xs shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#1C1917] font-semibold' : 'text-[#6B6359]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D9531E]" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Subtle Editorial Strip when Annotation Mode Active */}
      {askHighlightMode && (
        <div className="border-b border-[#E5DEC9] bg-[#FBF4EE] px-4 py-2 text-center text-xs text-[#6B4226]">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#D9531E]" />
            <span>
              <strong>批註模式已啟用</strong> — 頁面上標有赤陶橙細線之卡片、公式或圖示，點選即可喚出導師解說；亦可反白任意文句直接發問。
            </span>
          </span>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 mx-auto w-full max-w-7xl px-5 py-8 md:py-10 transition-all ${
          tutorOpen ? 'xl:pr-[460px]' : ''
        }`}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            report={reportAllTime}
            settings={settings}
            onNavigate={handleNavigate}
            onAsk={handleAsk}
            onLoadDemoData={handleLoadDemoData}
          />
        )}
        {activeTab === 'labs' && (
          <VisualLabsView
            activeLabId={activeLabId}
            onSelectLab={setActiveLabId}
            onAsk={handleAsk}
          />
        )}
        {activeTab === 'mcq' && (
          <MCQPracticeView
            initialTopicFilter={mcqTopicFilter}
            attempts={attempts}
            onRecordAttempt={handleRecordAttempt}
            onAsk={handleAsk}
          />
        )}
        {activeTab === 'report' && (
          <WeeklyReportView
            reportAllTime={reportAllTime}
            reportThisWeek={reportThisWeek}
            settings={settings}
            onNavigate={handleNavigate}
            onAsk={handleAsk}
            onLoadDemoData={handleLoadDemoData}
          />
        )}
        {activeTab === 'formulas' && <FormulaSheetView onAsk={handleAsk} />}
      </main>

      {/* Global Highlight-Text-to-Ask Popover */}
      <TextSelectionAskPopover activeTopicId={currentContextTopicId} onAsk={handleAsk} />

      {/* Slide-over Tutor Drawer */}
      <AITutorDrawer
        isOpen={tutorOpen}
        onClose={() => setTutorOpen(false)}
        activeContext={activeAskContext}
        messages={tutorMessages}
        isLoading={tutorLoading}
        errorNote={tutorErrorNote}
        settings={settings}
        onSendMessage={handleSendFollowUp}
        onClearHistory={() => setTutorMessages([])}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
        onLoadDemoData={handleLoadDemoData}
        onResetAllData={handleResetAllData}
      />
    </div>
  );
}
