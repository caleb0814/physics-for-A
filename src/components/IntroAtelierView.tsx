import React, { useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { UserSettings } from '../types/physics';
import { Physics3DViewport, Scene3DMode } from './three/Physics3DViewport';
import {
  AmbientLuxuryParticles,
  LuxuryEntranceCurtain,
} from './LuxuryEntrance';

interface IntroAtelierViewProps {
  settings: UserSettings;
  daysToExam: number;
  onUpdateTargetGrade: (grade: 'A' | 'B' | 'C') => void;
  onEnterApp: (destination: 'dashboard' | 'labs3d' | 'mcq') => void;
}

const SCULPTURE_TABS: {
  id: Scene3DMode;
  roman: string;
  unit: string;
  title: string;
  formula: string;
  note: string;
}[] = [
  {
    id: 'projectile3d',
    roman: 'I',
    unit: 'WPH11',
    title: '空間拋體與速度矢量',
    formula: 's = ut + ½at²  ·  vx = u cosθ',
    note: '等時金珠展示水平勻速與垂直加速解耦',
  },
  {
    id: 'inclined3d',
    roman: 'II',
    unit: 'WPH11',
    title: '斜面剛體受力分析',
    formula: 'Fnet = mg sinθ − μmg cosθ',
    note: '三維質心受力針：一眼分清 sinθ 與 cosθ',
  },
  {
    id: 'lattice3d',
    roman: 'III',
    unit: 'WPH11',
    title: '金屬晶格拉伸與楊氏模量',
    formula: 'E = σ / ε = FL / (AΔx)',
    note: '從原子鍵結直觀理解彈性限度與塑性滑移',
  },
  {
    id: 'polarisation3d',
    roman: 'IV',
    unit: 'WPH12',
    title: '電磁橫波與偏振濾光',
    formula: 'I = I₀ cos²θ  (Malus’s Law)',
    note: '三維黃銅偏振儀演示正交橫波穿透衰減',
  },
];

const QUICK_CALIBRATION = {
  question:
    'A stone is projected horizontally from a cliff. Neglecting air resistance, which quantity remains constant throughout the flight?',
  options: [
    'Resultant velocity',
    'Horizontal component of velocity',
    'Vertical component of velocity',
    'Kinetic energy of the stone',
  ],
  correctIndex: 1,
  feedbackRight:
    '精準！水平方向合外力為 0（aₓ = 0），故水平分速度恆定不變；而重力令垂直分速度以 g 持續增加。你已掌握 WPH11 拋體核心直覺。',
  feedbackWrong:
    '這是 Edexcel WPH11 經典伏位：拋體飛行時只受向下重力，水平合外力為 0，故僅「Horizontal component of velocity」維持恆定。',
};

export const IntroAtelierView: React.FC<IntroAtelierViewProps> = ({
  settings,
  daysToExam,
  onUpdateTargetGrade,
  onEnterApp,
}) => {
  const [curtainDone, setCurtainDone] = useState(false);
  const [leavingTo, setLeavingTo] = useState<'dashboard' | 'labs3d' | 'mcq' | null>(null);
  const [activeScene, setActiveScene] = useState<Scene3DMode>('projectile3d');
  const [dailyMinutes, setDailyMinutes] = useState<number>(35);
  const [quizPick, setQuizPick] = useState<number | null>(null);

  const currentSculpture =
    SCULPTURE_TABS.find((s) => s.id === activeScene) ?? SCULPTURE_TABS[0];

  const projectedHours = Math.round((daysToExam * dailyMinutes) / 60);
  const projectedPapers = Math.max(4, Math.round(projectedHours / 3.5));

  const triggerExit = (dest: 'dashboard' | 'labs3d' | 'mcq') => {
    setLeavingTo(dest);
    window.setTimeout(() => {
      onEnterApp(dest);
    }, 360);
  };

  return (
    <div
      className={`relative min-h-screen bg-[#FAF8F4] text-[#1C1917] flex flex-col transition-opacity duration-350 ${
        leavingTo ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Silk-Veil & Champagne-Gold Particle Entrance Curtain */}
      {!curtainDone && <LuxuryEntranceCurtain onComplete={() => setCurtainDone(true)} />}

      {/* Whisper-Subtle Interactive Ambient Gold-Dust Particles */}
      <AmbientLuxuryParticles />

      {/* Signature Hermès Orange Top Hairline */}
      <div className="relative z-10 h-[3px] w-full bg-[#D9531E]" />

      {/* Minimalist Opening Header */}
      <header className="relative z-10 border-b border-[#E5DEC9] bg-[#FAF8F4]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-6 h-14 flex items-center justify-between">
          <div>
            <p className="font-editorial text-lg font-semibold tracking-[0.18em] text-[#1C1917] leading-none">
              ATELIER PHYSIQUE
            </p>
            <p className="mt-0.5 text-[9px] uppercase tracking-[0.26em] text-[#8C857B]">
              Maison de Physique · Edexcel IAL AS Level
            </p>
          </div>

          <button
            type="button"
            onClick={() => triggerExit('dashboard')}
            className="text-[11px] uppercase tracking-[0.16em] text-[#6B6359] hover:text-[#D9531E] transition-colors cursor-pointer"
          >
            略過導覽直接進入 →
          </button>
        </div>
      </header>

      {/* Main Split Editorial Exhibition — balanced so full CTAs fit cleanly above the fold */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-7xl px-6 py-6 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* Left Column: Choreographed Manifesto & Interactive Calibration */}
          <div className="lg:col-span-6 space-y-5">
            <div
              className="space-y-3 animate-maison-up"
              style={{ animationDelay: curtainDone ? '0ms' : '1550ms' }}
            >
              <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-[#8C857B]">
                <span className="text-[#D9531E] font-semibold">Edition 2027 · May Exam</span>
                <span>/</span>
                <span>WPH11 · WPH12 · WPH13</span>
              </div>

              <h1 className="font-editorial text-4xl md:text-[44px] font-semibold tracking-tight text-[#1C1917] leading-[1.12]">
                以工匠之精準，
                <br />
                重塑 AS Physics 思維。
              </h1>

              <p className="text-[13.5px] text-[#57534E] leading-relaxed max-w-xl">
                專為備戰五月 Edexcel IAL 水平測試打造的互動研習殿堂。結合
                <strong className="text-[#1C1917] font-medium"> 3D 實時物理雕塑</strong>、
                <strong className="text-[#1C1917] font-medium"> 36 題 Past Paper 實戰</strong>、
                <strong className="text-[#1C1917] font-medium">每週弱項診斷檔案</strong>，以及隨時點選不明概念即席批註的私塾導師。
              </p>
            </div>

            {/* Interactive Step 1: Target Grade & Daily Study Pace Calibration */}
            <div
              className="border border-[#E5DEC9] bg-white/95 p-4 space-y-3 animate-maison-up"
              style={{ animationDelay: curtainDone ? '90ms' : '1680ms' }}
            >
              <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9531E] font-semibold">
                  01 · 互動備考定製
                </p>
                <span className="font-mono text-[11px] text-[#6B6359]">
                  距開考 {daysToExam} 日
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#57534E]">五月目標等級</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['A', 'B', 'C'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onUpdateTargetGrade(g)}
                        className={`border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          settings.targetGrade === g
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                            : 'border-[#E5DEC9] bg-[#FAF8F4] text-[#57534E] hover:border-[#1C1917]'
                        }`}
                      >
                        Grade {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">每日投入節奏</span>
                    <span className="font-mono font-medium text-[#1C1917]">{dailyMinutes} 分鐘</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    step={5}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full"
                  />
                  <p className="text-[11px] text-[#6B6359]">
                    累積 <strong className="font-mono text-[#1C1917]">{projectedHours} 小時</strong> · 約完成{' '}
                    <strong className="font-mono text-[#D9531E]">{projectedPapers} 套</strong> Past Paper
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Step 2: 1-Question Live Diagnostic Teaser */}
            <div
              className="border border-[#E5DEC9] bg-white/95 p-4 space-y-3 animate-maison-up"
              style={{ animationDelay: curtainDone ? '170ms' : '1800ms' }}
            >
              <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9531E] font-semibold">
                  02 · 即時互動暖身（WPH11 真題體驗）
                </p>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                  10-Second Check
                </span>
              </div>

              <p className="text-xs text-[#1C1917] leading-relaxed font-medium">
                {QUICK_CALIBRATION.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_CALIBRATION.options.map((opt, idx) => {
                  const picked = quizPick === idx;
                  const isRight = idx === QUICK_CALIBRATION.correctIndex;
                  let cls = 'border-[#E5DEC9] bg-[#FAF8F4] text-[#3D3833] hover:border-[#1C1917]';
                  if (quizPick !== null && isRight) {
                    cls = 'border-[#2D5A43] bg-[#F3F8F5] text-[#2D5A43] font-medium';
                  } else if (quizPick !== null && picked && !isRight) {
                    cls = 'border-[#9B2C2C] bg-[#FDF6F6] text-[#9B2C2C]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizPick(idx)}
                      className={`flex items-center justify-between gap-2 border px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${cls}`}
                    >
                      <span>{opt}</span>
                      {quizPick !== null && isRight && <Check className="w-3.5 h-3.5 shrink-0" />}
                      {quizPick !== null && picked && !isRight && <X className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {quizPick !== null && (
                <div className="border-l-2 border-[#D9531E] bg-[#FBF4EE] px-3 py-2 text-xs text-[#4A433C] leading-relaxed">
                  {quizPick === QUICK_CALIBRATION.correctIndex
                    ? QUICK_CALIBRATION.feedbackRight
                    : QUICK_CALIBRATION.feedbackWrong}
                </div>
              )}
            </div>

            {/* Primary Entry CTAs */}
            <div
              className="flex flex-wrap gap-3 pt-1 animate-maison-up"
              style={{ animationDelay: curtainDone ? '240ms' : '1920ms' }}
            >
              <button
                type="button"
                onClick={() => triggerExit('dashboard')}
                className="inline-flex items-center gap-2.5 bg-[#1C1917] hover:bg-[#D9531E] px-6 py-3 text-xs uppercase tracking-[0.16em] font-medium text-[#FAF8F4] transition-colors cursor-pointer"
              >
                <span>進入溫習殿堂</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerExit('labs3d')}
                className="inline-flex items-center gap-2 border border-[#1C1917] bg-white hover:bg-[#F3EFE7] px-5 py-3 text-xs uppercase tracking-[0.14em] font-medium text-[#1C1917] transition-colors cursor-pointer"
              >
                <span>直達 3D 立體實驗室</span>
              </button>
            </div>
          </div>

          {/* Right Column: Museum-Grade Interactive 3D Exhibition Stage */}
          <div
            className="lg:col-span-6 space-y-3.5 animate-maison-scale"
            style={{ animationDelay: curtainDone ? '120ms' : '1650ms' }}
          >
            <div className="border border-[#E5DEC9] bg-white/95 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-semibold">
                    Interactive 3D Exhibition · {currentSculpture.unit}
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] mt-0.5">
                    {currentSculpture.roman}. {currentSculpture.title}
                  </h2>
                </div>
                <span className="border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534E]">
                  PBR · 3D
                </span>
              </div>

              {/* Upgraded Museum-Grade 3D Sculpture Canvas */}
              <Physics3DViewport
                mode={activeScene}
                params={{
                  speed: 24,
                  angle: 48,
                  drag: true,
                  slopeAngle: 28,
                  frictionMu: 0.2,
                  strainPct: 18,
                  polariserAngle: 35,
                  waveFreq: 1.1,
                }}
                playing={true}
                autoRotate={true}
                heightClass="h-[340px] md:h-[375px]"
              />

              {/* Caption & Formula Plaque */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#E5DEC9] pt-2.5">
                <p className="text-xs text-[#6B6359]">{currentSculpture.note}</p>
                <code className="bg-[#FAF8F4] border border-[#E5DEC9] px-2.5 py-1 text-[11px] font-mono text-[#1C1917] shrink-0">
                  {currentSculpture.formula}
                </code>
              </div>

              {/* 4 Sculpture Switcher Plaques */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-[#E5DEC9]">
                {SCULPTURE_TABS.map((tab) => {
                  const active = tab.id === activeScene;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveScene(tab.id)}
                      className={`relative border-r border-b border-[#E5DEC9] px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#FBF4EE]' : 'bg-white hover:bg-[#FAF8F4]'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#D9531E]" />
                      )}
                      <p className="font-editorial text-sm font-semibold text-[#1C1917]">
                        {tab.roman}. {tab.unit}
                      </p>
                      <p className="text-[10.5px] text-[#6B6359] truncate mt-0.5">{tab.title}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Three Professionalism Pillars */}
            <div className="grid grid-cols-3 border border-[#E5DEC9] bg-white/95 divide-x divide-[#E5DEC9] text-center">
              <div className="p-3">
                <p className="font-editorial text-xl font-semibold text-[#1C1917]">3D + 2D</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mt-0.5">
                  十組互動儀器
                </p>
              </div>
              <div className="p-3">
                <p className="font-editorial text-xl font-semibold text-[#1C1917]">36 MCQs</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mt-0.5">
                  Edexcel 真題庫
                </p>
              </div>
              <div className="p-3">
                <p className="font-editorial text-xl font-semibold text-[#1C1917]">Weekly</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mt-0.5">
                  弱項數據追蹤
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
