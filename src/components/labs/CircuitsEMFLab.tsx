import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Cpu,
  Flame,
  Sun,
  Thermometer,
  ArrowUpDown,
  Zap,
} from 'lucide-react';
import { AskContext, LabProps } from '../../types/physics';

export const CircuitsEMFLab: React.FC<LabProps> = ({ onAsk }) => {
  const [activeTab, setActiveTab] = useState<'emf' | 'divider'>('emf');

  // --- Tab 1: EMF & Internal Resistance ---
  const [emf, setEmf] = useState<number>(9.0); // 1.5 - 12.0 V
  const [rInternal, setRInternal] = useState<number>(1.5); // 0.2 - 5.0 Ω
  const [rLoad, setRLoad] = useState<number>(4.5); // 0.5 - 20.0 Ω

  // --- Tab 2: Potential Divider ---
  const [sensorType, setSensorType] = useState<'ldr' | 'ntc'>('ldr');
  const [lightPct, setLightPct] = useState<number>(45); // 0 (dark) to 100 (bright)
  const [tempC, setTempC] = useState<number>(25); // 0 to 100 °C
  const [rFixedK, setRFixedK] = useState<number>(5.0); // 1.0 - 20.0 kΩ
  const [vSupply, setVSupply] = useState<number>(9.0); // 6 - 12 V
  const [sensorAtBottom, setSensorAtBottom] = useState<boolean>(true);

  // Smooth charge drift phase
  const [driftOffset, setDriftOffset] = useState<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);

  // --- EMF Physics ---
  const emfPhysics = useMemo(() => {
    const current = emf / (rLoad + rInternal);
    const terminalV = current * rLoad;
    const lostVolts = current * rInternal;
    const shortCircuitI = emf / rInternal;
    const powerLoad = current * current * rLoad;
    const powerInternal = current * current * rInternal;
    const maxPowerLoad = (emf * emf) / (4 * rInternal);
    const powerRatio = maxPowerLoad > 0 ? powerLoad / maxPowerLoad : 0;
    const isMaxPowerNear = Math.abs(rLoad - rInternal) / Math.max(0.2, rInternal) <= 0.14;
    const efficiencyPct = (rLoad / (rLoad + rInternal)) * 100;

    return {
      current,
      terminalV,
      lostVolts,
      shortCircuitI,
      powerLoad,
      powerInternal,
      maxPowerLoad,
      powerRatio,
      isMaxPowerNear,
      efficiencyPct,
    };
  }, [emf, rInternal, rLoad]);

  // --- Potential Divider Physics ---
  const divPhysics = useMemo(() => {
    // Realistic exponential response curves in kΩ
    const rSensorK =
      sensorType === 'ldr'
        ? 50 * Math.pow(10, -2 * (lightPct / 100)) // 50 kΩ (dark) -> 0.5 kΩ (bright)
        : 20 * Math.exp(-0.035 * tempC); // 20 kΩ (0°C) -> ~0.60 kΩ (100°C)

    const rTopK = sensorAtBottom ? rFixedK : rSensorK;
    const rBottomK = sensorAtBottom ? rSensorK : rFixedK;

    const vOut = vSupply * (rBottomK / (rTopK + rBottomK));
    const vTop = vSupply - vOut;
    const currentMa = vSupply / (rTopK + rBottomK); // V / kΩ = mA

    const scenarioText =
      sensorType === 'ldr'
        ? sensorAtBottom
          ? '自動街燈模式：環境越暗 → R_LDR 越大 → V_out 越高（自動開燈！）'
          : '陽光警報模式：光線越強 → R_LDR 越小 → 固定電阻分到嘅 V_out 越高！'
        : sensorAtBottom
          ? '低溫暖氣模式：溫度越低 → R_NTC 越大 → V_out 越高（天冷開暖氣！）'
          : '高溫散熱扇模式：溫度越高 → R_NTC 越小 → 固定電阻分到嘅 V_out 越高（自動開風扇！）';

    return {
      rSensorK,
      rTopK,
      rBottomK,
      vOut,
      vTop,
      currentMa,
      scenarioText,
    };
  }, [sensorType, lightPct, tempC, rFixedK, vSupply, sensorAtBottom]);

  // Animate current dots smoothly proportional to current
  useEffect(() => {
    const tick = (now: number) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;

      const speed =
        activeTab === 'emf'
          ? Math.min(180, 14 + emfPhysics.current * 24)
          : Math.min(160, 12 + divPhysics.currentMa * 35);

      setDriftOffset((prev) => (prev + dt * speed) % 1000);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastRef.current = null;
    };
  }, [activeTab, emfPhysics.current, divPhysics.currentMa]);

  const ask = (
    id: string,
    title: string,
    snippet: string,
    conceptKey: string,
    extraContext: string
  ) => {
    const ctx: AskContext = {
      id,
      topicId: 'electricity',
      title,
      snippet,
      sourceType: 'simulation',
      conceptKey,
      extraContext,
    };
    onAsk(ctx);
  };

  const emfLiveCtx = `ε=${emf.toFixed(1)} V, r=${rInternal.toFixed(1)} Ω, R=${rLoad.toFixed(1)} Ω ⇒ I=${emfPhysics.current.toFixed(2)} A, 端電壓 V=${emfPhysics.terminalV.toFixed(2)} V, 內阻壓降 Lost Volts Ir=${emfPhysics.lostVolts.toFixed(2)} V, 負載功率 P=${emfPhysics.powerLoad.toFixed(2)} W (最大可能功率 ${emfPhysics.maxPowerLoad.toFixed(2)} W 當 R=r)`;

  const divLiveCtx = `感測器=${sensorType === 'ldr' ? `LDR (光強 ${lightPct}%)` : `NTC Thermistor (溫度 ${tempC}°C)`}, R_sensor=${divPhysics.rSensorK.toFixed(2)} kΩ, 固定電阻 R₁=${rFixedK.toFixed(1)} kΩ, 位置=${sensorAtBottom ? '感測器在下 (量 V_out)' : '感測器在上'}, V_in=${vSupply.toFixed(1)} V ⇒ V_out=${divPhysics.vOut.toFixed(2)} V, V_top=${divPhysics.vTop.toFixed(2)} V`;

  // --- V vs I Graph Geometry ---
  const viGraph = useMemo(() => {
    const W = 340;
    const H = 220;
    const padL = 44;
    const padR = 20;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxI = Math.max(4, Math.ceil(emfPhysics.shortCircuitI * 1.1));
    const maxV = 13;

    const toX = (i: number) => padL + (i / maxI) * plotW;
    const toY = (v: number) => padT + ((maxV - v) / maxV) * plotH;

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      maxI,
      maxV,
      toX,
      toY,
      yIntX: toX(0),
      yIntY: toY(emf),
      xIntX: toX(emfPhysics.shortCircuitI),
      xIntY: toY(0),
      curX: toX(emfPhysics.current),
      curY: toY(emfPhysics.terminalV),
    };
  }, [emf, emfPhysics.shortCircuitI, emfPhysics.current, emfPhysics.terminalV]);

  // Helper to place animated current dots along a rectangular loop
  const loopDotPos = (tNorm: number, x0: number, y0: number, x1: number, y1: number) => {
    const w = x1 - x0;
    const h = y1 - y0;
    const perim = 2 * (w + h);
    const d = (((tNorm % 1) + 1) % 1) * perim;
    if (d < w) return { x: x0 + d, y: y0 };
    if (d < w + h) return { x: x1, y: y0 + (d - w) };
    if (d < 2 * w + h) return { x: x1 - (d - w - h), y: y1 };
    return { x: x0, y: y1 - (d - 2 * w - h) };
  };

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header + Segmented Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4">
        <div>
          <span className="rounded-sm border border-[#E5DEC9] bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#D9531E]">
            WPH12 • Electric Circuits
          </span>
          <h2 className="mt-1.5 font-editorial text-xl font-semibold text-[#1C1917]">
            電動勢內阻與分壓器感測電路實驗室 (EMF &amp; Potential Divider)
          </h2>
        </div>

        <div className="inline-flex rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('emf')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'emf'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <BatteryCharging className="h-3.5 w-3.5" />
            電動勢與內阻 (EMF &amp; r)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('divider')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'divider'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            分壓器感測電路 (Potential Divider)
          </button>
        </div>
      </div>

      {/* ===================== TAB 1: EMF & INTERNAL RESISTANCE ===================== */}
      {activeTab === 'emf' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Crisp SVG Circuit Diagram */}
            <div className="rounded-md border border-[#E5DEC9] bg-white p-4 lg:col-span-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-editorial text-sm font-semibold text-[#1C1917]">
                  實際電池與可變負載電路
                </span>
                <span className="font-mono font-semibold text-[#D9531E]">
                  I = {emfPhysics.current.toFixed(2)} A
                </span>
              </div>

              <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5">
                <svg viewBox="0 0 380 235" className="h-auto w-full select-none">
                  <rect x={0} y={0} width={380} height={235} fill="#FCFBF8" />

                  {/* Main Circuit Loop Wires */}
                  <rect
                    x={60}
                    y={52}
                    width={260}
                    height={146}
                    rx={3}
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth={1.8}
                  />

                  {/* Animated drifting conventional current dots */}
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const pos = loopDotPos(driftOffset / 240 + idx / 12, 60, 52, 320, 198);
                    return (
                      <circle
                        key={idx}
                        cx={pos.x}
                        cy={pos.y}
                        r={3}
                        fill="#D9531E"
                      />
                    );
                  })}

                  {/* Dashed Real Cell Box (ε + r) */}
                  <rect
                    x={106}
                    y={16}
                    width={168}
                    height={66}
                    rx={3}
                    fill="#FAF8F4"
                    stroke="#9B2C2C"
                    strokeWidth={1.4}
                    strokeDasharray="6 4"
                  />
                  <text x={190} y={30} textAnchor="middle" fill="#9B2C2C" fontSize={9.5} fontWeight={700}>
                    Real Cell 實際電池 (ε, r)
                  </text>

                  {/* Cell symbol inside box */}
                  <rect x={132} y={40} width={30} height={24} fill="#FAF8F4" />
                  <line x1={141} y1={37} x2={141} y2={67} stroke="#1C1917" strokeWidth={2.2} />
                  <line x1={152} y1={44} x2={152} y2={60} stroke="#1C1917" strokeWidth={4} />
                  <text x={132} y={42} fill="#9B2C2C" fontSize={10} fontWeight={800}>+</text>
                  <text x={146} y={76} textAnchor="middle" fill="#1C1917" fontSize={10} fontFamily="monospace">
                    ε={emf.toFixed(1)}V
                  </text>

                  {/* Internal Resistor r inside box */}
                  <rect
                    x={198}
                    y={42}
                    width={54}
                    height={20}
                    rx={2}
                    fill="#FAF0F0"
                    stroke="#9B2C2C"
                    strokeWidth={1.5}
                  />
                  <text x={225} y={55.5} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">
                    r={rInternal.toFixed(1)}Ω
                  </text>
                  <text x={225} y={76} textAnchor="middle" fill="#9B2C2C" fontSize={9} fontFamily="monospace">
                    Ir={emfPhysics.lostVolts.toFixed(2)}V
                  </text>

                  {/* Voltmeter V across cell terminals */}
                  <polyline points="92,52 92,118 168,118" fill="none" stroke="#1E3A5F" strokeWidth={1.5} />
                  <polyline points="212,118 288,118 288,52" fill="none" stroke="#1E3A5F" strokeWidth={1.5} />
                  <circle cx={92} cy={52} r={3.2} fill="#1E3A5F" />
                  <circle cx={288} cy={52} r={3.2} fill="#1E3A5F" />
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'emf-voltmeter',
                        '端電壓 Terminal p.d. (V = ε − Ir)',
                        `電壓表量度係端電壓 V = ${emfPhysics.terminalV.toFixed(2)} V（低於電動勢 ε = ${emf.toFixed(1)} V）`,
                        'emf-internal-resistance',
                        emfLiveCtx
                      )
                    }
                  >
                    <circle cx={190} cy={118} r={22} fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.8} />
                    <text x={190} y={115} textAnchor="middle" fill="#1E3A5F" fontSize={10} fontWeight={800}>
                      V
                    </text>
                    <text x={190} y={127} textAnchor="middle" fill="#1C1917" fontSize={9.5} fontFamily="monospace">
                      {emfPhysics.terminalV.toFixed(2)}V
                    </text>
                  </g>

                  {/* Ammeter A on right branch */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'emf-ammeter',
                        '電路總電流 I = ε / (R + r)',
                        `I = ${emf.toFixed(1)} / (${rLoad.toFixed(1)} + ${rInternal.toFixed(1)}) = ${emfPhysics.current.toFixed(2)} A`,
                        'emf-internal-resistance',
                        emfLiveCtx
                      )
                    }
                  >
                    <circle cx={320} cy={125} r={20} fill="#EFF5F1" stroke="#2D5A43" strokeWidth={1.8} />
                    <text x={320} y={122} textAnchor="middle" fill="#2D5A43" fontSize={10} fontWeight={800}>
                      A
                    </text>
                    <text x={320} y={134} textAnchor="middle" fill="#1C1917" fontSize={9} fontFamily="monospace">
                      {emfPhysics.current.toFixed(2)}A
                    </text>
                  </g>

                  {/* Variable Load Resistor R on bottom branch (crisp archival indicator, zero glow) */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'emf-load-resistor',
                        '外接負載電阻 R 與最大功率傳輸 (R = r)',
                        `R = ${rLoad.toFixed(1)} Ω，輸出功率 P = I²R = ${emfPhysics.powerLoad.toFixed(2)} W`,
                        'emf-internal-resistance',
                        emfLiveCtx
                      )
                    }
                  >
                    <rect
                      x={142}
                      y={180}
                      width={96}
                      height={36}
                      rx={3}
                      fill={emfPhysics.isMaxPowerNear ? '#FBF4EE' : '#FAF5EA'}
                      fillOpacity={Math.min(1, 0.4 + emfPhysics.powerRatio * 0.6)}
                      stroke={emfPhysics.isMaxPowerNear ? '#D9531E' : '#E5DEC9'}
                      strokeWidth={1}
                      strokeDasharray="3 2"
                    />
                    <rect
                      x={148}
                      y={186}
                      width={84}
                      height={24}
                      rx={2}
                      fill="#FFFFFF"
                      stroke={emfPhysics.isMaxPowerNear ? '#D9531E' : '#9A7228'}
                      strokeWidth={1.8}
                    />
                    {/* Variable resistor diagonal arrow */}
                    <line
                      x1={164}
                      y1={216}
                      x2={216}
                      y2={178}
                      stroke={emfPhysics.isMaxPowerNear ? '#D9531E' : '#9A7228'}
                      strokeWidth={1.6}
                    />
                    <polygon
                      points="218,176 210,178 215,184"
                      fill={emfPhysics.isMaxPowerNear ? '#D9531E' : '#9A7228'}
                    />
                    <text x={190} y={201.5} textAnchor="middle" fill="#1C1917" fontSize={10.5} fontWeight={700} fontFamily="monospace">
                      R = {rLoad.toFixed(1)} Ω
                    </text>
                    <text
                      x={190}
                      y={227}
                      textAnchor="middle"
                      fill={emfPhysics.isMaxPowerNear ? '#D9531E' : '#9A7228'}
                      fontSize={9.5}
                      fontWeight={600}
                      fontFamily="monospace"
                    >
                      P_load = {emfPhysics.powerLoad.toFixed(2)} W
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Live V vs I Graph */}
            <div className="rounded-md border border-[#E5DEC9] bg-white p-4 lg:col-span-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-editorial text-sm font-semibold text-[#1C1917]">
                  端電壓 V vs 電流 I 圖像 (V = −rI + ε)
                </span>
                <span className="text-[11px] text-[#6B6359]">點擊截距 / 斜率詢問導師 ↗</span>
              </div>

              <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5">
                <svg viewBox={`0 0 ${viGraph.W} ${viGraph.H}`} className="h-auto w-full select-none">
                  <rect x={0} y={0} width={viGraph.W} height={viGraph.H} fill="#FCFBF8" />

                  {/* Grid lines */}
                  {[0, 3, 6, 9, 12].map((v) => (
                    <g key={v}>
                      <line
                        x1={viGraph.padL}
                        y1={viGraph.toY(v)}
                        x2={viGraph.W - viGraph.padR}
                        y2={viGraph.toY(v)}
                        stroke={v === 0 ? '#1C1917' : '#EDE7DA'}
                        strokeWidth={v === 0 ? 1.4 : 1}
                      />
                      <text
                        x={viGraph.padL - 6}
                        y={viGraph.toY(v) + 3.5}
                        textAnchor="end"
                        fill="#6B6359"
                        fontSize={9}
                        fontFamily="monospace"
                      >
                        {v}
                      </text>
                    </g>
                  ))}
                  {/* Y axis */}
                  <line
                    x1={viGraph.padL}
                    y1={viGraph.padT}
                    x2={viGraph.padL}
                    y2={viGraph.toY(0)}
                    stroke="#1C1917"
                    strokeWidth={1.4}
                  />
                  {/* X labels */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const val = viGraph.maxI * f;
                    return (
                      <text
                        key={f}
                        x={viGraph.toX(val)}
                        y={viGraph.toY(0) + 14}
                        textAnchor="middle"
                        fill="#6B6359"
                        fontSize={9}
                        fontFamily="monospace"
                      >
                        {val.toFixed(1)}
                      </text>
                    );
                  })}
                  <text x={viGraph.W - 14} y={viGraph.H - 4} textAnchor="end" fill="#1C1917" fontSize={9.5} fontWeight={600}>
                    Current I (A)
                  </text>
                  <text x={10} y={13} fill="#1C1917" fontSize={9.5} fontWeight={600}>
                    V (V)
                  </text>

                  {/* V = -rI + ε Line */}
                  <line
                    x1={viGraph.yIntX}
                    y1={viGraph.yIntY}
                    x2={viGraph.xIntX}
                    y2={viGraph.xIntY}
                    stroke="#9B2C2C"
                    strokeWidth={2.5}
                  />

                  {/* Clickable Gradient = -r Triangle */}
                  {(() => {
                    const i1 = emfPhysics.shortCircuitI * 0.35;
                    const i2 = emfPhysics.shortCircuitI * 0.72;
                    const v1 = emf - rInternal * i1;
                    const v2 = emf - rInternal * i2;
                    return (
                      <g
                        data-askable="true"
                        className="cursor-pointer"
                        onClick={() =>
                          ask(
                            'emf-graph-gradient',
                            'V–I 圖的斜率 Gradient = −r (負內阻)',
                            `因為 V = −rI + ε 對照 y = mx + c，所以斜率 m = −r = −${rInternal.toFixed(1)} Ω！`,
                            'emf-internal-resistance',
                            emfLiveCtx
                          )
                        }
                      >
                        <polyline
                          points={`${viGraph.toX(i1)},${viGraph.toY(v1)} ${viGraph.toX(i1)},${viGraph.toY(v2)} ${viGraph.toX(i2)},${viGraph.toY(v2)}`}
                          fill="none"
                          stroke="#9A7228"
                          strokeWidth={1.5}
                          strokeDasharray="3 2"
                        />
                        <rect
                          x={viGraph.toX((i1 + i2) / 2) - 4}
                          y={viGraph.toY((v1 + v2) / 2) - 22}
                          width={88}
                          height={18}
                          rx={2}
                          fill="#FAF5EA"
                          stroke="#9A7228"
                          strokeWidth={1}
                        />
                        <text
                          x={viGraph.toX((i1 + i2) / 2) + 40}
                          y={viGraph.toY((v1 + v2) / 2) - 10}
                          textAnchor="middle"
                          fill="#1C1917"
                          fontSize={9}
                          fontWeight={700}
                        >
                          斜率 = −r (−{rInternal.toFixed(1)}Ω)
                        </text>
                      </g>
                    );
                  })()}

                  {/* Clickable y-intercept = ε */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'emf-graph-yintercept',
                        'V–I 圖的 y-截距 = 電動勢 ε (Open-circuit Voltage)',
                        `當電流 I = 0 時冇內阻壓降 (Ir = 0)，所以 y-截距 = ε = ${emf.toFixed(1)} V！`,
                        'emf-internal-resistance',
                        emfLiveCtx
                      )
                    }
                  >
                    <circle cx={viGraph.yIntX} cy={viGraph.yIntY} r={5} fill="#1E3A5F" stroke="#FCFBF8" strokeWidth={1.5} />
                    <rect
                      x={viGraph.yIntX + 8}
                      y={viGraph.yIntY - 10}
                      width={68}
                      height={17}
                      rx={2}
                      fill="#F0F4F8"
                      stroke="#1E3A5F"
                      strokeWidth={1}
                    />
                    <text x={viGraph.yIntX + 42} y={viGraph.yIntY + 1.5} textAnchor="middle" fill="#1E3A5F" fontSize={9} fontWeight={700}>
                      ε = {emf.toFixed(1)} V
                    </text>
                  </g>

                  {/* Current operating point (I, V) */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      ask(
                        'emf-operating-point',
                        '當前電路工作點 (I, V)',
                        `I = ${emfPhysics.current.toFixed(2)} A 時，端電壓 V = ${emfPhysics.terminalV.toFixed(2)} V，損失電壓 Ir = ${emfPhysics.lostVolts.toFixed(2)} V`,
                        'emf-internal-resistance',
                        emfLiveCtx
                      )
                    }
                  >
                    <line
                      x1={viGraph.curX}
                      y1={viGraph.toY(0)}
                      x2={viGraph.curX}
                      y2={viGraph.curY}
                      stroke="#D9531E"
                      strokeWidth={1.2}
                      strokeDasharray="3 2"
                    />
                    <line
                      x1={viGraph.padL}
                      y1={viGraph.curY}
                      x2={viGraph.curX}
                      y2={viGraph.curY}
                      stroke="#D9531E"
                      strokeWidth={1.2}
                      strokeDasharray="3 2"
                    />
                    <circle cx={viGraph.curX} cy={viGraph.curY} r={7.5} fill="#FBF4EE" stroke="#D9531E" strokeWidth={1} />
                    <circle cx={viGraph.curX} cy={viGraph.curY} r={4} fill="#D9531E" stroke="#FCFBF8" strokeWidth={1.2} />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* Controls + Lost Volts Bar + Power Transfer */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Sliders */}
            <div className="space-y-3.5 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 lg:col-span-5">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">電源電動勢 EMF ε</span>
                  <span className="font-mono font-bold text-[#1E3A5F]">{emf.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={12.0}
                  step={0.5}
                  value={emf}
                  onChange={(e) => setEmf(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#1E3A5F]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">內阻 Internal Resistance r</span>
                  <span className="font-mono font-bold text-[#9B2C2C]">{rInternal.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={5.0}
                  step={0.1}
                  value={rInternal}
                  onChange={(e) => setRInternal(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#9B2C2C]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[#6B6359]">外接可變電阻 Load R</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRLoad(Math.max(0.5, Number(rInternal.toFixed(1))))}
                      className="rounded-sm border border-[#D6CEBC] bg-white px-2 py-0.5 text-[10px] font-medium text-[#1C1917] transition-colors hover:border-[#D9531E] hover:text-[#D9531E]"
                    >
                      設為 R = r
                    </button>
                    <span className="font-mono font-bold text-[#9A7228]">{rLoad.toFixed(1)} Ω</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={20.0}
                  step={0.5}
                  value={rLoad}
                  onChange={(e) => setRLoad(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#9A7228]"
                />
              </div>
            </div>

            {/* Lost Volts Split Bar + Power Transfer */}
            <div className="space-y-3 lg:col-span-7">
              {/* Clickable Lost Volts (Ir) vs Terminal V Bar */}
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'emf-lost-volts-bar',
                    '損失電壓 Lost Volts (Ir) 點解隨負載減細而增加？',
                    `ε (${emf.toFixed(1)}V) = Terminal V (${emfPhysics.terminalV.toFixed(2)}V) + Lost Volts Ir (${emfPhysics.lostVolts.toFixed(2)}V)`,
                    'emf-internal-resistance',
                    `${emfLiveCtx}；當外電阻 R 減細 → 總電阻 (R+r) 減細 → 電流 I 增加 → 內阻食走嘅壓降 Ir 增加 → 端電壓 V = ε − Ir 下降！`
                  )
                }
                className="group w-full rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1C1917]">
                    電動勢能量分配：ε = V (端電壓) + Ir (Lost Volts)
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-[#1C1917]">總 ε = {emf.toFixed(1)} V</span>
                    <span className="text-[11px] text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                      詢問導師 ↗
                    </span>
                  </div>
                </div>

                <div className="flex h-7 w-full overflow-hidden rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] font-mono text-[11px] font-semibold">
                  <div
                    className="flex items-center justify-center bg-[#1E3A5F] text-[#FAF8F4] transition-all duration-200"
                    style={{ width: `${(emfPhysics.terminalV / emf) * 100}%` }}
                  >
                    {emfPhysics.terminalV / emf > 0.16 && `V = ${emfPhysics.terminalV.toFixed(2)}V`}
                  </div>
                  <div
                    className="flex items-center justify-center bg-[#9B2C2C] text-[#FAF8F4] transition-all duration-200"
                    style={{ width: `${(emfPhysics.lostVolts / emf) * 100}%` }}
                  >
                    {emfPhysics.lostVolts / emf > 0.16 && `Ir = ${emfPhysics.lostVolts.toFixed(2)}V`}
                  </div>
                </div>

                <div className="mt-2 flex justify-between font-mono text-[11px]">
                  <span className="text-[#1E3A5F]">
                    端電壓 V = {emfPhysics.terminalV.toFixed(2)} V ({emfPhysics.efficiencyPct.toFixed(0)}%)
                  </span>
                  <span className="text-[#9B2C2C]">
                    內阻壓降 Lost Volts Ir = {emfPhysics.lostVolts.toFixed(2)} V
                  </span>
                </div>
              </button>

              {/* Power Delivered to Load Card */}
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'emf-max-power-card',
                    '負載功率 P = I²R 與最大功率傳輸 (R = r)',
                    `目前 P_load = ${emfPhysics.powerLoad.toFixed(2)} W（理論最大功率 P_max = ε²/4r = ${emfPhysics.maxPowerLoad.toFixed(2)} W，於 R = r 時達到）`,
                    'emf-internal-resistance',
                    emfLiveCtx
                  )
                }
                className={`group w-full rounded-md border p-4 text-left transition-colors ${
                  emfPhysics.isMaxPowerNear
                    ? 'border-[#D9531E] bg-[#FBF4EE]'
                    : 'border-[#E5DEC9] bg-white hover:border-[#D9531E]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#D9531E]" />
                    <span className="text-xs font-semibold text-[#1C1917]">
                      負載輸出功率 P = I²R
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {emfPhysics.isMaxPowerNear ? (
                      <span className="rounded-sm bg-[#D9531E] px-2 py-0.5 text-[10px] font-medium text-[#FAF8F4]">
                        R ≈ r：最大功率傳輸 (Max Power Transfer)
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#6B6359]">
                        當 R = r ({rInternal.toFixed(1)} Ω) 時功率最大
                      </span>
                    )}
                    <span className="text-[11px] text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                      詢問導師 ↗
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <div className="font-mono text-2xl font-bold text-[#1C1917]">
                    {emfPhysics.powerLoad.toFixed(2)} <span className="text-sm font-normal text-[#6B6359]">W</span>
                  </div>
                  <div className="font-mono text-xs text-[#6B6359]">
                    P_max = {emfPhysics.maxPowerLoad.toFixed(2)} W · 內阻發熱 I²r = {emfPhysics.powerInternal.toFixed(2)} W
                  </div>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-[#F3EFE7]">
                  <div
                    className={`h-full transition-all duration-200 ${
                      emfPhysics.isMaxPowerNear ? 'bg-[#D9531E]' : 'bg-[#9A7228]'
                    }`}
                    style={{ width: `${Math.min(100, emfPhysics.powerRatio * 100)}%` }}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: POTENTIAL DIVIDER ===================== */}
      {activeTab === 'divider' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Live Potential Divider Circuit + Animated Voltage Split Bars */}
            <div className="rounded-md border border-[#E5DEC9] bg-white p-4 lg:col-span-7">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-editorial text-sm font-semibold text-[#1C1917]">
                  分壓器感測電路 ({sensorType === 'ldr' ? 'LDR 光敏電阻' : 'NTC 熱敏電阻'})
                </span>
                <span className="font-mono font-semibold text-[#1E3A5F]">
                  I = {divPhysics.currentMa.toFixed(2)} mA · V_out = {divPhysics.vOut.toFixed(2)} V
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                {/* Circuit SVG */}
                <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5 sm:col-span-8">
                  <svg viewBox="0 0 280 245" className="h-auto w-full select-none">
                    <rect x={0} y={0} width={280} height={245} fill="#FCFBF8" />

                    {/* Top Supply Rail +Vin */}
                    <line x1={34} y1={24} x2={220} y2={24} stroke="#9B2C2C" strokeWidth={2} />
                    <circle cx={34} cy={24} r={3.5} fill="#9B2C2C" />
                    <text x={34} y={14} fill="#9B2C2C" fontSize={10.5} fontWeight={700} fontFamily="monospace">
                      +V_in = {vSupply.toFixed(1)} V
                    </text>

                    {/* Bottom 0V Rail */}
                    <line x1={34} y1={216} x2={220} y2={216} stroke="#1C1917" strokeWidth={2} />
                    <circle cx={34} cy={216} r={3.5} fill="#1C1917" />
                    <text x={34} y={232} fill="#6B6359" fontSize={10.5} fontWeight={700} fontFamily="monospace">
                      0 V (Ground)
                    </text>

                    {/* Vertical Divider Spine */}
                    <line x1={120} y1={24} x2={120} y2={216} stroke="#1C1917" strokeWidth={1.8} />

                    {/* Animated vertical current dots */}
                    {Array.from({ length: 6 }).map((_, idx) => {
                      const y = 30 + ((driftOffset * 0.9 + idx * 31) % 180);
                      return <circle key={idx} cx={120} cy={y} r={2.8} fill="#D9531E" />;
                    })}

                    {/* Top Component (R_top) */}
                    {(() => {
                      const isSensor = !sensorAtBottom;
                      return (
                        <g
                          data-askable="true"
                          className="cursor-pointer"
                          onClick={() =>
                            ask(
                              'divider-top-resistor',
                              isSensor
                                ? `${sensorType === 'ldr' ? 'LDR' : 'NTC Thermistor'} 放在上方 (R_top)`
                                : `上方固定電阻 R_top = ${rFixedK.toFixed(1)} kΩ`,
                              `R_top = ${divPhysics.rTopK.toFixed(2)} kΩ，分得電壓 V_top = ${divPhysics.vTop.toFixed(2)} V`,
                              'potential-divider',
                              divLiveCtx
                            )
                          }
                        >
                          <rect
                            x={104}
                            y={50}
                            width={32}
                            height={54}
                            rx={2}
                            fill={isSensor ? '#F0F4F8' : '#F3EFE7'}
                            stroke={isSensor ? '#1E3A5F' : '#1C1917'}
                            strokeWidth={1.8}
                          />
                          {isSensor && sensorType === 'ldr' && (
                            <>
                              <circle cx={120} cy={77} r={24} fill="none" stroke="#9A7228" strokeWidth={1.3} strokeDasharray="3 2" />
                              <line x1={76} y1={52} x2={93} y2={66} stroke="#9A7228" strokeWidth={1.7} />
                              <polygon points="95,68 88,66 92,61" fill="#9A7228" />
                              <line x1={70} y1={66} x2={87} y2={80} stroke="#9A7228" strokeWidth={1.7} />
                              <polygon points="89,82 82,80 86,75" fill="#9A7228" />
                            </>
                          )}
                          {isSensor && sensorType === 'ntc' && (
                            <polyline points="96,98 106,98 136,56" fill="none" stroke="#9B2C2C" strokeWidth={1.9} />
                          )}
                          <text x={152} y={72} fill={isSensor ? '#1E3A5F' : '#1C1917'} fontSize={10} fontWeight={700}>
                            {isSensor ? (sensorType === 'ldr' ? 'LDR' : 'NTC') : '固定電阻 R₁'}
                          </text>
                          <text x={152} y={86} fill="#6B6359" fontSize={9.5} fontFamily="monospace">
                            {divPhysics.rTopK.toFixed(2)} kΩ
                          </text>
                        </g>
                      );
                    })()}

                    {/* Bottom Component (R_bottom) */}
                    {(() => {
                      const isSensor = sensorAtBottom;
                      return (
                        <g
                          data-askable="true"
                          className="cursor-pointer"
                          onClick={() =>
                            ask(
                              'divider-bottom-resistor',
                              isSensor
                                ? `${sensorType === 'ldr' ? 'LDR' : 'NTC Thermistor'} 放在下方 (R_bottom)`
                                : `下方固定電阻 R_bottom = ${rFixedK.toFixed(1)} kΩ`,
                              `R_bottom = ${divPhysics.rBottomK.toFixed(2)} kΩ，分得輸出電壓 V_out = ${divPhysics.vOut.toFixed(2)} V`,
                              'potential-divider',
                              divLiveCtx
                            )
                          }
                        >
                          <rect
                            x={104}
                            y={140}
                            width={32}
                            height={54}
                            rx={2}
                            fill={isSensor ? '#F0F4F8' : '#F3EFE7'}
                            stroke={isSensor ? '#1E3A5F' : '#1C1917'}
                            strokeWidth={1.8}
                          />
                          {isSensor && sensorType === 'ldr' && (
                            <>
                              <circle cx={120} cy={167} r={24} fill="none" stroke="#9A7228" strokeWidth={1.3} strokeDasharray="3 2" />
                              <line x1={76} y1={142} x2={93} y2={156} stroke="#9A7228" strokeWidth={1.7} />
                              <polygon points="95,158 88,156 92,151" fill="#9A7228" />
                              <line x1={70} y1={156} x2={87} y2={170} stroke="#9A7228" strokeWidth={1.7} />
                              <polygon points="89,172 82,170 86,165" fill="#9A7228" />
                            </>
                          )}
                          {isSensor && sensorType === 'ntc' && (
                            <polyline points="96,188 106,188 136,146" fill="none" stroke="#9B2C2C" strokeWidth={1.9} />
                          )}
                          <text x={44} y={163} textAnchor="end" fill={isSensor ? '#1E3A5F' : '#1C1917'} fontSize={10} fontWeight={700}>
                            {isSensor ? (sensorType === 'ldr' ? 'LDR' : 'NTC') : 'R₁'}
                          </text>
                          <text x={44} y={177} textAnchor="end" fill="#6B6359" fontSize={9.5} fontFamily="monospace">
                            {divPhysics.rBottomK.toFixed(2)}kΩ
                          </text>
                        </g>
                      );
                    })()}

                    {/* V_out Output Tap */}
                    <circle cx={120} cy={122} r={3.5} fill="#1E3A5F" />
                    <line x1={120} y1={122} x2={212} y2={122} stroke="#1E3A5F" strokeWidth={1.8} />
                    <circle cx={212} cy={122} r={3.5} fill="#1E3A5F" />
                    <circle cx={212} cy={216} r={3.5} fill="#1C1917" />
                    <line x1={212} y1={128} x2={212} y2={210} stroke="#1E3A5F" strokeWidth={1.3} strokeDasharray="3 3" />

                    <rect x={182} y={150} width={86} height={36} rx={3} fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.5} />
                    <text x={225} y={164} textAnchor="middle" fill="#1E3A5F" fontSize={9} fontWeight={700}>
                      輸出 V_out
                    </text>
                    <text x={225} y={179} textAnchor="middle" fill="#1C1917" fontSize={12} fontWeight={800} fontFamily="monospace">
                      {divPhysics.vOut.toFixed(2)} V
                    </text>
                  </svg>
                </div>

                {/* Animated Vertical Voltage Split Bar */}
                <div
                  data-askable="true"
                  onClick={() =>
                    ask(
                      'divider-voltage-bars',
                      '分壓比例規則 (Voltage Splits in Ratio of Resistance)',
                      `V_top : V_out = R_top : R_bottom = ${divPhysics.vTop.toFixed(2)} V : ${divPhysics.vOut.toFixed(2)} V`,
                      'potential-divider',
                      divLiveCtx
                    )
                  }
                  className="group flex cursor-pointer flex-col items-center rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-3 transition-colors hover:border-[#D9531E] sm:col-span-4"
                >
                  <div className="mb-2 text-[11px] font-semibold text-[#1C1917]">
                    電壓分配條 ({vSupply}V)
                  </div>
                  <div className="flex h-40 w-16 flex-col overflow-hidden rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] font-mono text-[10px] font-semibold">
                    <div
                      className="flex flex-col items-center justify-center bg-[#9B2C2C] text-[#FAF8F4] transition-all duration-200"
                      style={{ height: `${(divPhysics.vTop / vSupply) * 100}%` }}
                    >
                      {divPhysics.vTop / vSupply > 0.16 && (
                        <>
                          <span>V_top</span>
                          <span>{divPhysics.vTop.toFixed(1)}V</span>
                        </>
                      )}
                    </div>
                    <div
                      className="flex flex-col items-center justify-center bg-[#1E3A5F] text-[#FAF8F4] transition-all duration-200"
                      style={{ height: `${(divPhysics.vOut / vSupply) * 100}%` }}
                    >
                      {divPhysics.vOut / vSupply > 0.16 && (
                        <>
                          <span>V_out</span>
                          <span>{divPhysics.vOut.toFixed(1)}V</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-center text-[10px] text-[#6B6359]">
                    電阻越大，分到嘅電壓越大！
                  </div>
                  <div className="mt-1 text-[10px] text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </div>
                </div>
              </div>
            </div>

            {/* Controls & Formula Explanation */}
            <div className="space-y-3.5 lg:col-span-5">
              <div className="space-y-3 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4">
                {/* Sensor Selector */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSensorType('ldr')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-sm border py-2 text-xs font-medium transition-colors ${
                      sensorType === 'ldr'
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                        : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    LDR 光敏電阻
                  </button>
                  <button
                    type="button"
                    onClick={() => setSensorType('ntc')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-sm border py-2 text-xs font-medium transition-colors ${
                      sensorType === 'ntc'
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                        : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                    }`}
                  >
                    <Thermometer className="h-3.5 w-3.5" />
                    NTC 熱敏電阻
                  </button>
                </div>

                {/* Swap Sensor Position */}
                <button
                  type="button"
                  onClick={() => setSensorAtBottom((v) => !v)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[#D6CEBC] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#D9531E] hover:text-[#D9531E]"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  切換感測器位置：目前在 {sensorAtBottom ? '下方 (量 V_out)' : '上方 (R_top)'}
                </button>

                {/* Environment Slider */}
                {sensorType === 'ldr' ? (
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[#6B6359]">環境光強度 (Light Intensity)</span>
                      <span className="font-mono font-bold text-[#9A7228]">
                        {lightPct}% → R_LDR = {divPhysics.rSensorK.toFixed(2)} kΩ
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={lightPct}
                      onChange={(e) => setLightPct(parseInt(e.target.value, 10))}
                      className="w-full cursor-pointer accent-[#9A7228]"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C857B]">
                      <span>全黑 (50 kΩ)</span>
                      <span>強光 (0.5 kΩ)</span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[#6B6359]">環境溫度 (Temperature)</span>
                      <span className="font-mono font-bold text-[#9B2C2C]">
                        {tempC}°C → R_NTC = {divPhysics.rSensorK.toFixed(2)} kΩ
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={tempC}
                      onChange={(e) => setTempC(parseInt(e.target.value, 10))}
                      className="w-full cursor-pointer accent-[#9B2C2C]"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C857B]">
                      <span>0°C (20 kΩ)</span>
                      <span>100°C (0.6 kΩ)</span>
                    </div>
                  </div>
                )}

                {/* Fixed Resistor R1 */}
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#6B6359]">固定電阻 R₁</span>
                    <span className="font-mono font-semibold text-[#1E3A5F]">{rFixedK.toFixed(1)} kΩ</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={0.5}
                    value={rFixedK}
                    onChange={(e) => setRFixedK(parseFloat(e.target.value))}
                    className="w-full cursor-pointer accent-[#1E3A5F]"
                  />
                </div>

                {/* Supply Vin */}
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#6B6359]">電源電壓 V_in</span>
                    <span className="font-mono font-semibold text-[#D9531E]">{vSupply.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={12}
                    step={1}
                    value={vSupply}
                    onChange={(e) => setVSupply(parseFloat(e.target.value))}
                    className="w-full cursor-pointer accent-[#D9531E]"
                  />
                </div>
              </div>

              {/* Clickable Potential Divider Equation Card */}
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  ask(
                    'divider-formula-card',
                    '分壓器公式 V_out = V_in × R_bottom / (R_top + R_bottom)',
                    `V_out = ${vSupply.toFixed(1)} × ${divPhysics.rBottomK.toFixed(2)} / (${divPhysics.rTopK.toFixed(2)} + ${divPhysics.rBottomK.toFixed(2)}) = ${divPhysics.vOut.toFixed(2)} V`,
                    'potential-divider',
                    `${divLiveCtx}；${divPhysics.scenarioText}`
                  )
                }
                className="group w-full rounded-md border border-[#E5DEC9] bg-white p-4 text-left transition-colors hover:border-[#D9531E]"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#1E3A5F]">
                  <span className="flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-[#D9531E]" />
                    分壓公式 (4 分解釋題重點)
                  </span>
                  <span className="font-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs font-medium text-[#1C1917]">
                  V_out = V_in × R_bottom / (R_top + R_bottom)
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B6359]">
                  = {vSupply.toFixed(1)} × {divPhysics.rBottomK.toFixed(2)} / ({divPhysics.rTopK.toFixed(2)} + {divPhysics.rBottomK.toFixed(2)}) ={' '}
                  <span className="font-bold text-[#D9531E]">{divPhysics.vOut.toFixed(2)} V</span>
                </div>
                <div className="mt-2.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] text-[#1C1917]">
                  {divPhysics.scenarioText}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CircuitsEMFLab;
