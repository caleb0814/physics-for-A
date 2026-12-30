import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Waves,
  Sun,
  AlertOctagon,
  Eye,
  Zap,
} from 'lucide-react';
import { AskContext, LabProps } from '../../types/physics';

const PLANCK_H = 6.63e-34; // J s
const ELECTRON_E = 1.6e-19; // C
const ELECTRON_M = 9.11e-31; // kg
const SPEED_C = 3.0e8; // m s^-1

interface MetalSpec {
  id: string;
  nameEn: string;
  nameZh: string;
  symbol: string;
  workFunctionEv: number;
  plateColor: string;
}

const METALS: MetalSpec[] = [
  { id: 'cs', nameEn: 'Caesium', nameZh: '銫 (Cs)', symbol: 'Cs', workFunctionEv: 2.1, plateColor: '#B8922E' },
  { id: 'na', nameEn: 'Sodium', nameZh: '鈉 (Na)', symbol: 'Na', workFunctionEv: 2.3, plateColor: '#8A8D8F' },
  { id: 'zn', nameEn: 'Zinc', nameZh: '鋅 (Zn)', symbol: 'Zn', workFunctionEv: 4.3, plateColor: '#6E7881' },
  { id: 'cu', nameEn: 'Copper', nameZh: '銅 (Cu)', symbol: 'Cu', workFunctionEv: 4.7, plateColor: '#B85D3B' },
];

// Physically accurate visible spectrum colors in muted archival inks readable on #FCFBF8 cream paper
function frequencyToLightVisual(f14: number): { color: string; tint: string; bandLabel: string } {
  if (f14 < 4.0) return { color: '#7A2E2E', tint: '#F6ECEC', bandLabel: 'IR 紅外線' };
  if (f14 < 4.8) return { color: '#B83227', tint: '#FAECEB', bandLabel: 'Red 紅光' };
  if (f14 < 5.1) return { color: '#D9531E', tint: '#FBF4EE', bandLabel: 'Orange 橙光' };
  if (f14 < 5.3) return { color: '#9A7228', tint: '#FAF5EA', bandLabel: 'Yellow 黃光' };
  if (f14 < 6.1) return { color: '#2D5A43', tint: '#EFF5F1', bandLabel: 'Green 綠光' };
  if (f14 < 6.7) return { color: '#1E4E79', tint: '#EDF3F8', bandLabel: 'Blue 藍光' };
  if (f14 < 7.5) return { color: '#583A82', tint: '#F2EEF7', bandLabel: 'Violet 紫光' };
  return { color: '#6E356B', tint: '#F5EEF4', bandLabel: 'UV 紫外線' };
}

const SPECTRUM_BANDS = [
  '#7A2E2E',
  '#B83227',
  '#D9531E',
  '#9A7228',
  '#2D5A43',
  '#1E4E79',
  '#583A82',
  '#6E356B',
];

export const WavesQuantumLab: React.FC<LabProps> = ({ onAsk }) => {
  const [activeTab, setActiveTab] = useState<'standing-wave' | 'photoelectric'>('standing-wave');

  // --- Tab 1: Stationary Waves on a String ---
  const [harmonic, setHarmonic] = useState<number>(3);
  const [lengthM, setLengthM] = useState<number>(1.2);
  const [tensionN, setTensionN] = useState<number>(80);
  const [muGm, setMuGm] = useState<number>(2.0); // g/m
  const [isWavePlaying, setIsWavePlaying] = useState<boolean>(true);
  const [showPhaseComparison, setShowPhaseComparison] = useState<boolean>(true);
  const [phaseTime, setPhaseTime] = useState<number>(0);

  // --- Tab 2: Photoelectric Effect ---
  const [metalId, setMetalId] = useState<string>('cs');
  const [freq14, setFreq14] = useState<number>(7.5); // × 10^14 Hz
  const [intensity, setIntensity] = useState<number>(5); // 1 - 10
  const [photoClock, setPhotoClock] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);

  useEffect(() => {
    const shouldAnimate =
      (activeTab === 'standing-wave' && isWavePlaying) || activeTab === 'photoelectric';

    if (!shouldAnimate) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;

      if (activeTab === 'standing-wave') {
        setPhaseTime((t) => t + dt);
      } else {
        setPhotoClock((t) => t + dt);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [activeTab, isWavePlaying]);

  const ask = (
    id: string,
    title: string,
    snippet: string,
    conceptKey: string,
    extraContext: string
  ) => {
    const ctx: AskContext = {
      id,
      topicId: 'waves-quantum',
      title,
      snippet,
      sourceType: 'simulation',
      conceptKey,
      extraContext,
    };
    onAsk(ctx);
  };

  // --- Stationary Wave Physics ---
  const wavePhysics = useMemo(() => {
    const muKgM = muGm * 1e-3;
    const speed = Math.sqrt(tensionN / muKgM);
    const wavelength = (2 * lengthM) / harmonic;
    const frequency = (harmonic * speed) / (2 * lengthM);
    const nodeSpacing = wavelength / 2;
    const numNodes = harmonic + 1;
    const numAntinodes = harmonic;

    return {
      muKgM,
      speed,
      wavelength,
      frequency,
      nodeSpacing,
      numNodes,
      numAntinodes,
    };
  }, [harmonic, lengthM, tensionN, muGm]);

  // --- Photoelectric Physics ---
  const selectedMetal = useMemo(
    () => METALS.find((m) => m.id === metalId) ?? METALS[0],
    [metalId]
  );

  const photoPhysics = useMemo(() => {
    const fHz = freq14 * 1e14;
    const photonEnergyJ = PLANCK_H * fHz;
    const photonEnergyEv = photonEnergyJ / ELECTRON_E;
    const workFuncJ = selectedMetal.workFunctionEv * ELECTRON_E;
    const thresholdFHz = workFuncJ / PLANCK_H;
    const thresholdF14 = thresholdFHz / 1e14;
    const emitted = fHz > thresholdFHz;
    const ekMaxJ = emitted ? photonEnergyJ - workFuncJ : 0;
    const ekMaxEv = emitted ? photonEnergyEv - selectedMetal.workFunctionEv : 0;
    const vMax = emitted ? Math.sqrt((2 * ekMaxJ) / ELECTRON_M) : 0;
    const wavelengthNm = (SPEED_C / fHz) * 1e9;
    const photocurrentUa = emitted ? intensity * 4.2 : 0;
    const visual = frequencyToLightVisual(freq14);

    return {
      fHz,
      photonEnergyJ,
      photonEnergyEv,
      workFuncJ,
      thresholdFHz,
      thresholdF14,
      emitted,
      ekMaxJ,
      ekMaxEv,
      vMax,
      wavelengthNm,
      photocurrentUa,
      visual,
    };
  }, [freq14, selectedMetal, intensity]);

  // --- Standing Wave SVG Geometry ---
  const stringStartX = 64;
  const stringEndX = 590;
  const stringSpan = stringEndX - stringStartX;
  const stringMidY = 128;
  const maxAmp = 54;
  const visualOmega = 3.2 + Math.min(6.5, wavePhysics.frequency / 80);
  const cosPhase = Math.cos(visualOmega * phaseTime);

  const wavePaths = useMemo(() => {
    const ptsLive: string[] = [];
    const ptsEnvPos: string[] = [];
    const ptsEnvNeg: string[] = [];
    const samples = 140;

    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const x = stringStartX + frac * stringSpan;
      const spatial = Math.sin(harmonic * Math.PI * frac);
      const yLive = stringMidY - maxAmp * spatial * cosPhase;
      const yPos = stringMidY - maxAmp * Math.abs(spatial);
      const yNeg = stringMidY + maxAmp * Math.abs(spatial);
      ptsLive.push(`${x.toFixed(1)},${yLive.toFixed(1)}`);
      ptsEnvPos.push(`${x.toFixed(1)},${yPos.toFixed(1)}`);
      ptsEnvNeg.push(`${x.toFixed(1)},${yNeg.toFixed(1)}`);
    }

    return {
      live: `M ${ptsLive.join(' L ')}`,
      envPos: `M ${ptsEnvPos.join(' L ')}`,
      envNeg: `M ${ptsEnvNeg.join(' L ')}`,
    };
  }, [harmonic, cosPhase, stringSpan]);

  // Phase comparison particle positions (fraction of string length)
  const p1Frac = 0.3 / harmonic; // inside loop 1
  const p2Frac = 0.65 / harmonic; // also inside loop 1 -> IN PHASE with P1
  const p3Frac = harmonic >= 2 ? 1.5 / harmonic : null; // inside loop 2 -> ANTIPHASE with P1

  const waveLiveCtx = `n=${harmonic}, L=${lengthM.toFixed(2)} m, T=${tensionN} N, μ=${muGm.toFixed(1)} g/m (${wavePhysics.muKgM.toExponential(2)} kg/m) ⇒ v=${wavePhysics.speed.toFixed(1)} m/s, λ=${wavePhysics.wavelength.toFixed(2)} m, f=${wavePhysics.frequency.toFixed(1)} Hz`;

  const photoLiveCtx = `金屬=${selectedMetal.nameEn} (φ=${selectedMetal.workFunctionEv.toFixed(1)} eV, f₀=${photoPhysics.thresholdF14.toFixed(2)}×10¹⁴ Hz), 入射光 f=${freq14.toFixed(1)}×10¹⁴ Hz (${photoPhysics.visual.bandLabel}, E_photon=${photoPhysics.photonEnergyEv.toFixed(2)} eV), 光強=${intensity}/10 ⇒ ${
    photoPhysics.emitted
      ? `有光電子射出! E_k,max=${photoPhysics.ekMaxEv.toFixed(2)} eV, v_max=${(photoPhysics.vMax / 1e5).toFixed(2)}×10⁵ m/s`
      : 'f < f₀，零光電子射出!'
  }`;

  // --- Photoelectric Ek_max vs f Graph Geometry ---
  const peGraph = useMemo(() => {
    const W = 360;
    const H = 225;
    const padL = 48;
    const padR = 18;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const fMin = 0;
    const fMax = 16; // ×10^14 Hz
    const eMin = -5.5; // eV
    const eMax = 4.5; // eV

    const toX = (f: number) => padL + ((f - fMin) / (fMax - fMin)) * plotW;
    const toY = (ev: number) => padT + ((eMax - ev) / (eMax - eMin)) * plotH;

    const yZero = toY(0);
    const xF0 = toX(photoPhysics.thresholdF14);
    const yNegPhi = toY(-selectedMetal.workFunctionEv);
    const fEnd = 15.5;
    const eEnd = (PLANCK_H * fEnd * 1e14) / ELECTRON_E - selectedMetal.workFunctionEv;
    const xEnd = toX(fEnd);
    const yEnd = toY(eEnd);

    const curX = toX(freq14);
    const curY = toY(photoPhysics.ekMaxEv);

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      toX,
      toY,
      yZero,
      xF0,
      yNegPhi,
      xEnd,
      yEnd,
      curX,
      curY,
    };
  }, [photoPhysics.thresholdF14, photoPhysics.ekMaxEv, selectedMetal.workFunctionEv, freq14]);

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header + Segmented Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4">
        <div>
          <span className="rounded-sm border border-[#E5DEC9] bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#D9531E]">
            WPH12 • Waves &amp; Nature of Light
          </span>
          <h2 className="mt-1.5 font-editorial text-xl font-semibold text-[#1C1917]">
            波動駐波與光電效應互動實驗室 (Waves &amp; Quantum Lab)
          </h2>
        </div>

        <div className="inline-flex rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('standing-wave')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'standing-wave'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Waves className="h-3.5 w-3.5" />
            弦上駐波 (Stationary Waves)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photoelectric')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'photoelectric'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            光電效應 (Photoelectric Effect)
          </button>
        </div>
      </div>

      {/* ===================== TAB 1: STATIONARY WAVES ===================== */}
      {activeTab === 'standing-wave' && (
        <div className="space-y-4">
          {/* Animated String Viewport */}
          <div className="rounded-md border border-[#E5DEC9] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="rounded-sm border border-[#1E3A5F]/30 bg-[#F0F4F8] px-2.5 py-0.5 font-medium text-[#1E3A5F]">
                  第 {harmonic} 諧波 ({harmonic === 1 ? 'Fundamental / 1st' : `${harmonic}th`} Harmonic)
                </span>
                <span className="font-mono text-[#6B6359]">
                  {wavePhysics.numNodes} Nodes (波節) · {wavePhysics.numAntinodes} Antinodes (波腹)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPhaseComparison((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors ${
                    showPhaseComparison
                      ? 'border-[#D9531E] bg-[#FBF4EE] text-[#D9531E]'
                      : 'border-[#D6CEBC] bg-white text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  相位對比 (Phase)
                </button>
                <button
                  type="button"
                  onClick={() => setIsWavePlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#1C1917] px-3 py-1 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#D9531E]"
                >
                  {isWavePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isWavePlaying ? '暫停' : '播放'}
                </button>
              </div>
            </div>

            <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-2">
              <svg viewBox="0 0 680 250" className="h-auto w-full select-none">
                <rect x={0} y={0} width={680} height={250} fill="#FCFBF8" />

                {/* Subtle vertical archival grid lines */}
                {Array.from({ length: 11 }).map((_, i) => {
                  const gx = stringStartX + (i / 10) * stringSpan;
                  return (
                    <line
                      key={i}
                      x1={gx}
                      y1={30}
                      x2={gx}
                      y2={196}
                      stroke="#EDE7DA"
                      strokeWidth={1}
                    />
                  );
                })}

                {/* Left Vibration Generator / Fixed Clamp */}
                <rect x={24} y={102} width={40} height={52} rx={3} fill="#F3EFE7" stroke="#1C1917" strokeWidth={1.5} />
                <text x={44} y={125} textAnchor="middle" fill="#1C1917" fontSize={9.5} fontWeight={700}>
                  Vib
                </text>
                <text x={44} y={138} textAnchor="middle" fill="#D9531E" fontSize={8.5} fontFamily="monospace" fontWeight={700}>
                  {wavePhysics.frequency.toFixed(0)}Hz
                </text>

                {/* Right Pulley + Hanging Mass for Tension T */}
                <circle cx={stringEndX + 12} cy={138} r={12} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.8} />
                <circle cx={stringEndX + 12} cy={138} r={3} fill="#1C1917" />
                <line x1={stringEndX} y1={128} x2={stringEndX + 12} y2={126} stroke="#1E3A5F" strokeWidth={2} />
                <line x1={stringEndX + 24} y1={138} x2={stringEndX + 24} y2={188} stroke="#1C1917" strokeWidth={1.6} />
                <rect x={stringEndX + 6} y={188} width={36} height={30} rx={2} fill="#FAF5EA" stroke="#9A7228" strokeWidth={1.5} />
                <text x={stringEndX + 24} y={206} textAnchor="middle" fill="#1C1917" fontSize={9.5} fontWeight={700} fontFamily="monospace">
                  {tensionN}N
                </text>
                <text x={stringEndX + 24} y={230} textAnchor="middle" fill="#6B6359" fontSize={9}>
                  張力 T
                </text>

                {/* Equilibrium center line */}
                <line
                  x1={stringStartX}
                  y1={stringMidY}
                  x2={stringEndX}
                  y2={stringMidY}
                  stroke="#A89C84"
                  strokeWidth={1.1}
                  strokeDasharray="4 4"
                />

                {/* Standing Wave Envelope */}
                <path d={wavePaths.envPos} fill="none" stroke="#1E3A5F" strokeWidth={1.2} strokeDasharray="5 4" opacity={0.38} />
                <path d={wavePaths.envNeg} fill="none" stroke="#1E3A5F" strokeWidth={1.2} strokeDasharray="5 4" opacity={0.38} />

                {/* Live Vibrating String (crisp Prussian Navy ink, zero glow) */}
                <path
                  d={wavePaths.live}
                  fill="none"
                  stroke="#1E3A5F"
                  strokeWidth={2.8}
                />

                {/* Antinode markers (A) */}
                {Array.from({ length: harmonic }).map((_, idx) => {
                  const frac = (idx + 0.5) / harmonic;
                  const ax = stringStartX + frac * stringSpan;
                  return (
                    <g
                      key={`a-${idx}`}
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        ask(
                          'standing-wave-antinode',
                          '波腹 Antinode (A) 的物理意義',
                          '波腹處兩列相反方向行波永遠相長干涉 (Constructive Interference)，振幅最大！',
                          'standing-waves',
                          waveLiveCtx
                        )
                      }
                    >
                      <line
                        x1={ax}
                        y1={stringMidY - maxAmp - 4}
                        x2={ax}
                        y2={stringMidY + maxAmp + 4}
                        stroke="#9A7228"
                        strokeWidth={1.1}
                        strokeDasharray="2 3"
                        opacity={0.7}
                      />
                      <text x={ax} y={stringMidY - maxAmp - 12} textAnchor="middle" fill="#9A7228" fontSize={11} fontWeight={800}>
                        A
                      </text>
                    </g>
                  );
                })}

                {/* Node markers (N) */}
                {Array.from({ length: harmonic + 1 }).map((_, idx) => {
                  const frac = idx / harmonic;
                  const nx = stringStartX + frac * stringSpan;
                  return (
                    <g
                      key={`n-${idx}`}
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        ask(
                          'standing-wave-node',
                          '波節 Node (N) 為何永遠唔郁？',
                          '波節處入射波與反射波相位差永遠係 π (180°)，發生完全相消干涉 (Destructive Interference)，振幅恆為 0。',
                          'standing-waves',
                          waveLiveCtx
                        )
                      }
                    >
                      <circle cx={nx} cy={stringMidY} r={6} fill="#FAF0F0" stroke="#9B2C2C" strokeWidth={1} />
                      <circle cx={nx} cy={stringMidY} r={3.2} fill="#9B2C2C" />
                      <text x={nx} y={stringMidY + 18} textAnchor="middle" fill="#9B2C2C" fontSize={10.5} fontWeight={800}>
                        N
                      </text>
                    </g>
                  );
                })}

                {/* λ/2 Bracket between first two adjacent nodes */}
                {(() => {
                  const n0x = stringStartX;
                  const n1x = stringStartX + stringSpan / harmonic;
                  const by = 204;
                  return (
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        ask(
                          'standing-wave-half-lambda',
                          '點解相鄰兩個波節 (Node) 距離係 λ/2 而唔係 λ？',
                          `相鄰兩波節距離 = λ/2 = ${wavePhysics.nodeSpacing.toFixed(3)} m（一個完整波長 λ 包含 2 個 loop！）`,
                          'standing-waves',
                          waveLiveCtx
                        )
                      }
                    >
                      <line x1={n0x} y1={by - 7} x2={n0x} y2={by + 5} stroke="#1C1917" strokeWidth={1.4} />
                      <line x1={n1x} y1={by - 7} x2={n1x} y2={by + 5} stroke="#1C1917" strokeWidth={1.4} />
                      <line x1={n0x} y1={by} x2={n1x} y2={by} stroke="#1C1917" strokeWidth={1.4} />
                      <rect
                        x={(n0x + n1x) / 2 - 48}
                        y={by - 10}
                        width={96}
                        height={20}
                        rx={2}
                        fill="#FAF8F4"
                        stroke="#D6CEBC"
                        strokeWidth={1}
                      />
                      <text x={(n0x + n1x) / 2} y={by + 3.5} textAnchor="middle" fill="#1C1917" fontSize={10.5} fontWeight={700} fontFamily="monospace">
                        λ/2 = {wavePhysics.nodeSpacing.toFixed(2)}m
                      </text>
                    </g>
                  );
                })()}

                {/* Total string length L bracket */}
                <g>
                  <line x1={stringStartX} y1={234} x2={stringEndX} y2={234} stroke="#A89C84" strokeWidth={1.2} />
                  <text x={(stringStartX + stringEndX) / 2} y={246} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">
                    弦長 L = {lengthM.toFixed(2)} m = {harmonic} × (λ/2)
                  </text>
                </g>

                {/* Phase Comparison Particles */}
                {showPhaseComparison && (
                  <g>
                    {[
                      { frac: p1Frac, label: 'P₁', color: '#2D5A43', tint: '#EFF5F1' },
                      { frac: p2Frac, label: 'P₂ (同相)', color: '#2D5A43', tint: '#EFF5F1' },
                      ...(p3Frac !== null
                        ? [{ frac: p3Frac, label: 'P₃ (反相 π)', color: '#D9531E', tint: '#FBF4EE' }]
                        : []),
                    ].map((pt) => {
                      const px = stringStartX + pt.frac * stringSpan;
                      const py = stringMidY - maxAmp * Math.sin(harmonic * Math.PI * pt.frac) * cosPhase;
                      return (
                        <g
                          key={pt.label}
                          data-askable="true"
                          className="cursor-pointer"
                          onClick={() =>
                            ask(
                              'standing-wave-phase-particles',
                              '駐波同相 (In Phase) 與反相 (Antiphase)',
                              '同一個環 (loop) 內所有質點同相 (Δφ = 0)，一齊上落；跨過一個波節嘅相鄰環質點完全反相 (Δφ = π rad = 180°)！',
                              'standing-waves',
                              waveLiveCtx
                            )
                          }
                        >
                          <circle cx={px} cy={py} r={8.5} fill={pt.tint} stroke={pt.color} strokeWidth={1} />
                          <circle cx={px} cy={py} r={4.5} fill={pt.color} stroke="#FCFBF8" strokeWidth={1.2} />
                          <text
                            x={px}
                            y={py < stringMidY ? py - 12 : py + 19}
                            textAnchor="middle"
                            fill={pt.color}
                            fontSize={10}
                            fontWeight={800}
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Standing Wave Controls + Live Metrics */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Controls */}
            <div className="space-y-3.5 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 lg:col-span-5">
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="font-medium text-[#1C1917]">諧波階數 Harmonic n</span>
                  <span className="font-mono font-bold text-[#D9531E]">n = {harmonic}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setHarmonic(n)}
                      className={`rounded-sm border py-1.5 font-mono text-xs font-semibold transition-colors ${
                        harmonic === n
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                          : 'border-[#D6CEBC] bg-white text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917]'
                      }`}
                    >
                      n={n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">弦長 String Length L</span>
                  <span className="font-mono font-semibold text-[#1E3A5F]">{lengthM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={lengthM}
                  onChange={(e) => setLengthM(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#1E3A5F]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">張力 Tension T</span>
                  <span className="font-mono font-semibold text-[#9A7228]">{tensionN} N</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={tensionN}
                  onChange={(e) => setTensionN(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#9A7228]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">線密度 Mass per unit length μ</span>
                  <span className="font-mono font-semibold text-[#9B2C2C]">
                    {muGm.toFixed(1)} g/m <span className="text-[#8C857B]">({wavePhysics.muKgM.toExponential(1)} kg/m)</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={5.0}
                  step={0.1}
                  value={muGm}
                  onChange={(e) => setMuGm(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#9B2C2C]"
                />
              </div>
            </div>

            {/* Live Clickable Metrics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'sw-speed',
                    '弦上波速公式 v = √(T/μ)',
                    `v = √(${tensionN} / ${wavePhysics.muKgM.toExponential(2)}) = ${wavePhysics.speed.toFixed(1)} m s⁻¹`,
                    'standing-waves',
                    `${waveLiveCtx}；記住 μ 一定要由 g/m 轉成 kg/m (×10⁻³)！張力變 4 倍，波速變 2 倍。`
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>波速 Wave Speed</span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#1E3A5F]">
                  {wavePhysics.speed.toFixed(1)} <span className="text-sm font-normal text-[#6B6359]">m s⁻¹</span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B6359]">v = √(T / μ)</div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'sw-wavelength',
                    '駐波波長公式 λ = 2L / n',
                    `λ = 2 × ${lengthM.toFixed(2)} / ${harmonic} = ${wavePhysics.wavelength.toFixed(3)} m`,
                    'standing-waves',
                    `${waveLiveCtx}；因為每個 loop 係 λ/2，n 個 loop 總長度 L = n(λ/2) ⇒ λ = 2L/n。`
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>波長 Wavelength</span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#1C1917]">
                  {wavePhysics.wavelength.toFixed(3)} <span className="text-sm font-normal text-[#6B6359]">m</span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B6359]">
                  λ = 2L / n · 相鄰波節 λ/2 = {wavePhysics.nodeSpacing.toFixed(3)} m
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'sw-frequency',
                    '第 n 諧波頻率 f_n = nv / (2L)',
                    `f_${harmonic} = ${wavePhysics.frequency.toFixed(1)} Hz (基頻 f₁ = ${(wavePhysics.frequency / harmonic).toFixed(1)} Hz)`,
                    'standing-waves',
                    `${waveLiveCtx}；結合 v = fλ 及 λ = 2L/n 即得 f_n = (n/2L)√(T/μ)。`
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>諧波頻率 Frequency f_{harmonic}</span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#D9531E]">
                  {wavePhysics.frequency.toFixed(1)} <span className="text-sm font-normal text-[#6B6359]">Hz</span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B6359]">
                  f_n = nv / (2L) = {harmonic} × f₁
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'sw-phase-card',
                    '駐波 vs 行波相位差 (Stationary vs Progressive Phase)',
                    '同環質點 Δφ = 0 (In Phase)；相鄰環質點 Δφ = π (Antiphase)；行波相位差則連續變化。',
                    'standing-waves',
                    `${waveLiveCtx}；Edexcel WPH12 必考對比題：Stationary wave 唔傳遞淨能量，振幅隨位置改變，而且同一 loop 內所有質點同相。`
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#2D5A43] font-semibold">
                  <span>相位比較 (Phase Comparison)</span>
                  <span className="normal-case tracking-normal font-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 text-xs leading-relaxed text-[#1C1917]">
                  <span className="font-semibold text-[#2D5A43]">P₁ &amp; P₂ (同環)：</span>同相 (Δφ = 0)
                  <br />
                  <span className="font-semibold text-[#D9531E]">
                    {harmonic >= 2 ? 'P₁ & P₃ (相鄰環)：' : '切換至 n ≥ 2：'}
                  </span>
                  {harmonic >= 2 ? '反相 (Δφ = π rad)' : '可觀察跨波節反相粒子 P₃'}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: PHOTOELECTRIC EFFECT ===================== */}
      {activeTab === 'photoelectric' && (
        <div className="space-y-4">
          {/* Threshold Alert Banner when hf < phi */}
          {!photoPhysics.emitted && (
            <div
              data-askable="true"
              onClick={() =>
                ask(
                  'pe-below-threshold-alert',
                  '點解低於閾值頻率 f₀ 開最大光強都冇光電子？',
                  `目前 f = ${freq14.toFixed(1)}×10¹⁴ Hz < f₀ = ${photoPhysics.thresholdF14.toFixed(2)}×10¹⁴ Hz，單個光子能量 (${photoPhysics.photonEnergyEv.toFixed(2)} eV) 細過逸出功 φ (${selectedMetal.workFunctionEv.toFixed(1)} eV)！`,
                  'photoelectric',
                  `${photoLiveCtx}；根據光量子模型，光子與電子係一對一吸收 (one-to-one interaction)，電子唔可以儲起幾個低能光子！呢個係波動說無法解釋嘅證據。`
                )
              }
              className="group flex cursor-pointer items-center gap-3 rounded-md border border-[#9B2C2C]/40 bg-[#FAF0F0] px-4 py-3 text-sm text-[#1C1917] transition-colors hover:border-[#9B2C2C]"
            >
              <AlertOctagon className="h-5 w-5 shrink-0 text-[#9B2C2C]" />
              <div className="flex-1">
                <span className="font-semibold text-[#9B2C2C]">
                  低於閾值頻率 f₀ ({photoPhysics.thresholdF14.toFixed(2)}×10¹⁴ Hz) — 就算光強開到最大都冇光電子！
                </span>
                <span className="ml-2 text-xs text-[#6B6359]">
                  （單個光子能量 hf = {photoPhysics.photonEnergyEv.toFixed(2)} eV &lt; φ = {selectedMetal.workFunctionEv.toFixed(1)} eV）
                </span>
              </div>
              <span className="shrink-0 text-xs text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                詢問導師 ↗
              </span>
            </div>
          )}

          {/* Photocell Animation + Ek_max vs f Graph */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Animated Photocell SVG */}
            <div className="rounded-md border border-[#E5DEC9] bg-white p-4 lg:col-span-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-editorial text-sm font-semibold text-[#1C1917]">
                  真空光電管模擬 (Photocell Tube)
                </span>
                <span
                  className="rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold"
                  style={{
                    backgroundColor: photoPhysics.visual.tint,
                    color: photoPhysics.visual.color,
                    border: `1px solid ${photoPhysics.visual.color}55`,
                  }}
                >
                  {photoPhysics.visual.bandLabel} · λ = {photoPhysics.wavelengthNm.toFixed(0)} nm
                </span>
              </div>

              <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5">
                <svg viewBox="0 0 380 230" className="h-auto w-full select-none">
                  <rect x={0} y={0} width={380} height={230} fill="#FCFBF8" />

                  {/* Light cone hitting cathode (flat archival wash, no neon gradient) */}
                  <polygon
                    points="62,40 72,26 112,92 112,160"
                    fill={photoPhysics.visual.color}
                    fillOpacity={0.14}
                  />

                  {/* Light source housing */}
                  <g transform="translate(26, 12) rotate(32)">
                    <rect x={0} y={0} width={44} height={22} rx={3} fill="#F3EFE7" stroke="#1C1917" strokeWidth={1.5} />
                    <rect x={42} y={3} width={6} height={16} rx={1} fill={photoPhysics.visual.color} />
                  </g>

                  {/* Evacuated Glass Bulb */}
                  <rect
                    x={78}
                    y={64}
                    width={230}
                    height={118}
                    rx={56}
                    fill="#FAF8F4"
                    fillOpacity={0.7}
                    stroke="#A89C84"
                    strokeWidth={1.6}
                  />
                  <text x={193} y={80} textAnchor="middle" fill="#8C857B" fontSize={8.5} letterSpacing="0.1em">
                    VACUUM PHOTOCELL
                  </text>

                  {/* Metal Emitter Plate (Cathode) */}
                  <rect
                    x={106}
                    y={92}
                    width={12}
                    height={66}
                    rx={2}
                    fill={selectedMetal.plateColor}
                    stroke="#1C1917"
                    strokeWidth={1.2}
                  />
                  <text x={112} y={173} textAnchor="middle" fill="#1C1917" fontSize={10} fontWeight={700}>
                    {selectedMetal.symbol} (φ={selectedMetal.workFunctionEv}eV)
                  </text>

                  {/* Collector Plate (Anode) */}
                  <rect x={274} y={96} width={9} height={58} rx={1.5} fill="#D6CEBC" stroke="#1C1917" strokeWidth={1.2} />
                  <text x={278} y={173} textAnchor="middle" fill="#6B6359" fontSize={10}>
                    Anode (+)
                  </text>

                  {/* Animated Incident Photon Wavelets (count scales with intensity) */}
                  {Array.from({ length: Math.max(2, Math.round(intensity * 0.8 + 1)) }).map((_, i, arr) => {
                    const progress = (photoClock * 0.9 + i / arr.length) % 1;
                    const sx = 64 + progress * 44;
                    const sy = 36 + progress * (74 + ((i % 3) - 1) * 16);
                    return (
                      <g key={`ph-${i}`} transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(56)`}>
                        <path
                          d="M -10,0 Q -7,-4 -4,0 T 2,0 T 8,0"
                          fill="none"
                          stroke={photoPhysics.visual.color}
                          strokeWidth={1.8}
                        />
                        <polygon points="8,-2.5 13,0 8,2.5" fill={photoPhysics.visual.color} />
                      </g>
                    );
                  })}

                  {/* Animated Photoelectrons (only if hf > phi) */}
                  {photoPhysics.emitted &&
                    Array.from({ length: intensity + 1 }).map((_, i, arr) => {
                      const speedFactor = 0.35 + Math.sqrt(Math.max(0.05, photoPhysics.ekMaxEv)) * 0.72;
                      const progress = (photoClock * speedFactor + i / arr.length) % 1;
                      const ex = 122 + progress * 148;
                      const ey = 104 + ((i * 23) % 42);
                      return (
                        <g key={`el-${i}`}>
                          <line
                            x1={Math.max(120, ex - 10 * speedFactor)}
                            y1={ey}
                            x2={ex}
                            y2={ey}
                            stroke="#1E3A5F"
                            strokeWidth={1.4}
                            opacity={0.35}
                          />
                          <circle cx={ex} cy={ey} r={4.5} fill="#1E3A5F" stroke="#FCFBF8" strokeWidth={0.9} />
                          <text x={ex} y={ey + 2.3} textAnchor="middle" fill="#FAF8F4" fontSize={6.5} fontWeight={800}>
                            e⁻
                          </text>
                        </g>
                      );
                    })}

                  {/* External Circuit + Microammeter */}
                  <polyline
                    points="112,158 112,208 174,208"
                    fill="none"
                    stroke="#6B6359"
                    strokeWidth={1.5}
                  />
                  <polyline
                    points="212,208 278,208 278,154"
                    fill="none"
                    stroke="#6B6359"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={193}
                    cy={208}
                    r={18}
                    fill="#FFFFFF"
                    stroke={photoPhysics.emitted ? '#1E3A5F' : '#A89C84'}
                    strokeWidth={1.6}
                  />
                  <text
                    x={193}
                    y={206}
                    textAnchor="middle"
                    fill={photoPhysics.emitted ? '#1E3A5F' : '#8C857B'}
                    fontSize={8.5}
                    fontWeight={700}
                    fontFamily="monospace"
                  >
                    {photoPhysics.photocurrentUa.toFixed(1)}
                  </text>
                  <text x={193} y={217} textAnchor="middle" fill="#6B6359" fontSize={7.5}>
                    μA
                  </text>
                </svg>
              </div>
            </div>

            {/* Interactive Ek_max vs f Graph */}
            <div className="rounded-md border border-[#E5DEC9] bg-white p-4 lg:col-span-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-editorial text-sm font-semibold text-[#1C1917]">
                  E_k,max vs 頻率 f 圖像 (點擊特徵詢問導師)
                </span>
                <span className="font-mono text-[11px] text-[#6B6359]">E_k,max = hf − φ</span>
              </div>

              <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5">
                <svg viewBox={`0 0 ${peGraph.W} ${peGraph.H}`} className="h-auto w-full select-none">
                  <rect x={0} y={0} width={peGraph.W} height={peGraph.H} fill="#FCFBF8" />

                  {/* Horizontal grid */}
                  {[-4, -2, 0, 2, 4].map((ev) => (
                    <g key={ev}>
                      <line
                        x1={peGraph.padL}
                        y1={peGraph.toY(ev)}
                        x2={peGraph.W - peGraph.padR}
                        y2={peGraph.toY(ev)}
                        stroke={ev === 0 ? '#1C1917' : '#EDE7DA'}
                        strokeWidth={ev === 0 ? 1.4 : 1}
                      />
                      <text
                        x={peGraph.padL - 6}
                        y={peGraph.toY(ev) + 3.5}
                        textAnchor="end"
                        fill="#6B6359"
                        fontSize={9}
                        fontFamily="monospace"
                      >
                        {ev}
                      </text>
                    </g>
                  ))}
                  {/* Y Axis */}
                  <line
                    x1={peGraph.padL}
                    y1={peGraph.padT}
                    x2={peGraph.padL}
                    y2={peGraph.H - peGraph.padB}
                    stroke="#1C1917"
                    strokeWidth={1.4}
                  />
                  {/* X ticks */}
                  {[0, 4, 8, 12, 16].map((f) => (
                    <text
                      key={f}
                      x={peGraph.toX(f)}
                      y={peGraph.yZero + 13}
                      textAnchor="middle"
                      fill="#6B6359"
                      fontSize={9}
                      fontFamily="monospace"
                    >
                      {f}
                    </text>
                  ))}
                  <text x={peGraph.W - 12} y={peGraph.yZero - 5} textAnchor="end" fill="#1C1917" fontSize={9.5} fontWeight={600}>
                    f (×10¹⁴ Hz)
                  </text>
                  <text x={14} y={14} fill="#1C1917" fontSize={9.5} fontWeight={600}>
                    E_k,max (eV)
                  </text>

                  {/* Extrapolated dashed line below x-axis (0 to f0) */}
                  <line
                    x1={peGraph.padL}
                    y1={peGraph.yNegPhi}
                    x2={peGraph.xF0}
                    y2={peGraph.yZero}
                    stroke="#A89C84"
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                  />

                  {/* Real emission line above x-axis (f0 to fEnd) */}
                  <line
                    x1={peGraph.xF0}
                    y1={peGraph.yZero}
                    x2={peGraph.xEnd}
                    y2={peGraph.yEnd}
                    stroke="#1E3A5F"
                    strokeWidth={2.5}
                  />

                  {/* Clickable Gradient = h Triangle */}
                  {(() => {
                    const fA = Math.min(13, photoPhysics.thresholdF14 + 1.2);
                    const fB = Math.min(15.2, fA + 2.6);
                    const eA = (PLANCK_H * fA * 1e14) / ELECTRON_E - selectedMetal.workFunctionEv;
                    const eB = (PLANCK_H * fB * 1e14) / ELECTRON_E - selectedMetal.workFunctionEv;
                    return (
                      <g
                        data-askable="true"
                        className="cursor-pointer"
                        onClick={() =>
                          ask(
                            'pe-graph-gradient',
                            'E_k,max–f 圖的斜率 Gradient = h (普朗克常數)',
                            '所有金屬的斜率完全一樣，都等於 Planck constant h = 6.63 × 10⁻³⁴ J s！換金屬只會令直線左右平移。',
                            'photoelectric',
                            photoLiveCtx
                          )
                        }
                      >
                        <polyline
                          points={`${peGraph.toX(fA)},${peGraph.toY(eA)} ${peGraph.toX(fB)},${peGraph.toY(eA)} ${peGraph.toX(fB)},${peGraph.toY(eB)}`}
                          fill="none"
                          stroke="#9A7228"
                          strokeWidth={1.5}
                          strokeDasharray="3 2"
                        />
                        <rect
                          x={peGraph.toX(fB) - 30}
                          y={peGraph.toY(eA) + 4}
                          width={68}
                          height={17}
                          rx={2}
                          fill="#FAF5EA"
                          stroke="#9A7228"
                          strokeWidth={1}
                        />
                        <text
                          x={peGraph.toX(fB) + 4}
                          y={peGraph.toY(eA) + 15.5}
                          textAnchor="middle"
                          fill="#1C1917"
                          fontSize={9}
                          fontWeight={700}
                        >
                          斜率 = h
                        </text>
                      </g>
                    );
                  })()}

                  {/* Clickable x-intercept f0 */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'pe-graph-f0',
                        'x-截距 = 閾值頻率 f₀ (Threshold Frequency)',
                        `f₀ = φ / h = ${photoPhysics.thresholdF14.toFixed(2)} × 10¹⁴ Hz`,
                        'photoelectric',
                        photoLiveCtx
                      )
                    }
                  >
                    <circle cx={peGraph.xF0} cy={peGraph.yZero} r={5} fill="#9B2C2C" stroke="#FCFBF8" strokeWidth={1.5} />
                    <rect
                      x={peGraph.xF0 - 26}
                      y={peGraph.yZero + 16}
                      width={54}
                      height={16}
                      rx={2}
                      fill="#FAF0F0"
                      stroke="#9B2C2C"
                      strokeWidth={1}
                    />
                    <text x={peGraph.xF0 + 1} y={peGraph.yZero + 27} textAnchor="middle" fill="#9B2C2C" fontSize={8.5} fontWeight={700}>
                      f₀={photoPhysics.thresholdF14.toFixed(1)}
                    </text>
                  </g>

                  {/* Clickable y-intercept -phi */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'pe-graph-phi',
                        'y-截距 = −φ (負逸出功 −Work Function)',
                        `將直線向後延長至 f = 0，y-截距 = −φ = −${selectedMetal.workFunctionEv.toFixed(1)} eV`,
                        'photoelectric',
                        photoLiveCtx
                      )
                    }
                  >
                    <circle cx={peGraph.padL} cy={peGraph.yNegPhi} r={5} fill="#D9531E" stroke="#FCFBF8" strokeWidth={1.5} />
                    <rect
                      x={peGraph.padL + 8}
                      y={peGraph.yNegPhi - 8}
                      width={74}
                      height={17}
                      rx={2}
                      fill="#FBF4EE"
                      stroke="#D9531E"
                      strokeWidth={1}
                    />
                    <text x={peGraph.padL + 45} y={peGraph.yNegPhi + 3.5} textAnchor="middle" fill="#1C1917" fontSize={8.5} fontWeight={700}>
                      −φ = −{selectedMetal.workFunctionEv.toFixed(1)}eV
                    </text>
                  </g>

                  {/* Current Operating Point */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'pe-operating-point',
                        '當前工作點 (Operating Point)',
                        `f = ${freq14.toFixed(1)}×10¹⁴ Hz ⇒ E_k,max = ${photoPhysics.ekMaxEv.toFixed(2)} eV`,
                        'photoelectric',
                        photoLiveCtx
                      )
                    }
                  >
                    <line
                      x1={peGraph.curX}
                      y1={peGraph.yZero}
                      x2={peGraph.curX}
                      y2={peGraph.curY}
                      stroke={photoPhysics.visual.color}
                      strokeWidth={1.2}
                      strokeDasharray="3 2"
                    />
                    <circle
                      cx={peGraph.curX}
                      cy={peGraph.curY}
                      r={7.5}
                      fill={photoPhysics.visual.tint}
                      stroke={photoPhysics.visual.color}
                      strokeWidth={1}
                    />
                    <circle
                      cx={peGraph.curX}
                      cy={peGraph.curY}
                      r={4}
                      fill={photoPhysics.visual.color}
                      stroke="#FCFBF8"
                      strokeWidth={1.2}
                    />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* Photoelectric Controls + Clickable Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Controls */}
            <div className="space-y-3.5 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 lg:col-span-5">
              <div>
                <div className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C857B]">
                  選擇金屬板 (Target Metal &amp; φ)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {METALS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMetalId(m.id)}
                      className={`rounded-sm border px-2.5 py-2 text-left transition-colors ${
                        metalId === m.id
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                          : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{m.nameZh}</div>
                      <div
                        className={`font-mono text-[11px] ${
                          metalId === m.id ? 'text-[#E5DEC9]' : 'text-[#9A7228]'
                        }`}
                      >
                        φ = {m.workFunctionEv.toFixed(1)} eV
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">入射光頻率 Frequency f</span>
                  <span className="font-mono font-bold" style={{ color: photoPhysics.visual.color }}>
                    {freq14.toFixed(1)} × 10¹⁴ Hz
                  </span>
                </div>
                <input
                  type="range"
                  min={3.0}
                  max={15.0}
                  step={0.1}
                  value={freq14}
                  onChange={(e) => setFreq14(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#D9531E]"
                />
                {/* Discrete archival pigment spectrum reference strip (zero neon gradients) */}
                <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-sm border border-[#E5DEC9]">
                  {SPECTRUM_BANDS.map((hex) => (
                    <div key={hex} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">光強度 Intensity (每秒光子數)</span>
                  <span className="font-mono font-semibold text-[#9A7228]">{intensity} / 10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={intensity}
                  onChange={(e) => setIntensity(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer accent-[#9A7228]"
                />
              </div>
            </div>

            {/* Clickable Quantum Metrics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'pe-photon-energy',
                    '光子能量 E = hf (記得 eV 轉 J！)',
                    `E = ${photoPhysics.photonEnergyEv.toFixed(2)} eV = ${photoPhysics.photonEnergyJ.toExponential(2)} J`,
                    'photoelectric',
                    photoLiveCtx
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>單個光子能量 E = hf</span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold text-[#1C1917]">
                  {photoPhysics.photonEnergyEv.toFixed(2)} eV
                </div>
                <div className="font-mono text-[11px] text-[#6B6359]">
                  {photoPhysics.photonEnergyJ.toExponential(2)} J
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'pe-ek-max',
                    '光電子最大動能 E_k,max = hf − φ 與最大速率 v_max',
                    photoPhysics.emitted
                      ? `E_k,max = ${photoPhysics.ekMaxEv.toFixed(2)} eV, v_max = ${(photoPhysics.vMax / 1e5).toFixed(2)} × 10⁵ m s⁻¹`
                      : '低於閾值頻率 f₀，E_k,max = 0（無發射）',
                    'photoelectric',
                    photoLiveCtx
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3 text-[#1E3A5F]" />
                    最大動能 E_k,max
                  </span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold text-[#1E3A5F]">
                  {photoPhysics.ekMaxEv.toFixed(2)} eV
                </div>
                <div className="font-mono text-[11px] text-[#6B6359]">
                  v_max = {(photoPhysics.vMax / 1e5).toFixed(2)} × 10⁵ m s⁻¹
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'pe-work-function',
                    '逸出功 Work Function (φ) 與閾值頻率 f₀',
                    `${selectedMetal.nameEn}: φ = ${selectedMetal.workFunctionEv.toFixed(1)} eV (${photoPhysics.workFuncJ.toExponential(2)} J), f₀ = ${photoPhysics.thresholdF14.toFixed(2)}×10¹⁴ Hz`,
                    'photoelectric',
                    photoLiveCtx
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>逸出功 φ &amp; 閾值頻率 f₀</span>
                  <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xl font-bold text-[#9B2C2C]">
                  φ = {selectedMetal.workFunctionEv.toFixed(1)} eV
                </div>
                <div className="font-mono text-[11px] text-[#6B6359]">
                  f₀ = {photoPhysics.thresholdF14.toFixed(2)} × 10¹⁴ Hz
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'pe-intensity-trap',
                    '增加光強 (Intensity) 係改變咩？Edexcel 必考伏位！',
                    `光強只增加每秒到達金屬板的光子數目 ⇒ 光電流 (${photoPhysics.photocurrentUa.toFixed(1)} μA) 上升，但完全唔會改變 E_k,max！`,
                    'photoelectric',
                    photoLiveCtx
                  )
                }
                className="group rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#9A7228] font-semibold">
                  <span>光強 vs 頻率伏位</span>
                  <span className="normal-case tracking-normal font-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-[#1C1917]">
                  I = {photoPhysics.photocurrentUa.toFixed(1)} μA
                </div>
                <div className="text-[11px] text-[#6B6359]">
                  ↑光強 → ↑光電流（唔影響 E_k,max）
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WavesQuantumLab;
