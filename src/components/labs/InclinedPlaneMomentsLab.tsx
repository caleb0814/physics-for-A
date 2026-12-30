import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Scale,
  Zap,
  Sliders,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { LabProps, AskContext } from '../../types/physics';

const G = 9.81;

export const InclinedPlaneMomentsLab: React.FC<LabProps> = ({ onAsk }) => {
  const [activeTab, setActiveTab] = useState<'incline' | 'moments'>('incline');

  // ==================== TAB 1: INCLINED PLANE STATE ====================
  const [slopeDeg, setSlopeDeg] = useState<number>(30);
  const [mass, setMass] = useState<number>(5);
  const [mu, setMu] = useState<number>(0.25);
  const [rampLength, setRampLength] = useState<number>(6);
  const [slideDist, setSlideDist] = useState<number>(0);
  const [isSliding, setIsSliding] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const slideTimeRef = useRef<number>(0);

  const slopeRad = (slopeDeg * Math.PI) / 180;
  const weight = mass * G;
  const mgSin = weight * Math.sin(slopeRad);
  const mgCos = weight * Math.cos(slopeRad);
  const normalR = mgCos;
  const maxFriction = mu * normalR;
  const isAccelerating = mgSin > maxFriction + 1e-4;
  const actualFriction = isAccelerating ? maxFriction : mgSin;
  const netForce = isAccelerating ? mgSin - actualFriction : 0;
  const accel = netForce / mass;

  const totalHeight = rampLength * Math.sin(slopeRad);
  const clampedDist = Math.min(slideDist, rampLength);
  const currentHeight = Math.max(0, (rampLength - clampedDist) * Math.sin(slopeRad));

  const totalInitialEnergy = mass * G * totalHeight;
  const currentGPE = mass * G * currentHeight;
  const workAgainstFriction = actualFriction * clampedDist;
  const currentKE = isAccelerating ? Math.max(0, totalInitialEnergy - currentGPE - workAgainstFriction) : 0;
  const currentSpeed = Math.sqrt((2 * currentKE) / mass);
  const totalSlideTime = isAccelerating && accel > 0 ? Math.sqrt((2 * rampLength) / accel) : 0;

  // Slide animation loop
  useEffect(() => {
    if (!isSliding || !isAccelerating || accel <= 0) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    // Sync time from current distance
    slideTimeRef.current = Math.sqrt((2 * clampedDist) / accel);

    const step = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;

      slideTimeRef.current += dt;
      const nextDist = 0.5 * accel * slideTimeRef.current * slideTimeRef.current;
      if (nextDist >= rampLength) {
        setSlideDist(rampLength);
        setIsSliding(false);
        return;
      }
      setSlideDist(nextDist);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isSliding, isAccelerating, accel, rampLength]);

  useEffect(() => {
    if (!isAccelerating) {
      setIsSliding(false);
      setSlideDist(0);
    } else if (slideDist > rampLength) {
      setSlideDist(rampLength);
    }
  }, [isAccelerating, rampLength, slideDist]);

  const buildInclineContext = () =>
    `[Live Inclined Plane Lab] θ = ${slopeDeg}°, m = ${mass} kg, μ = ${mu.toFixed(2)}, L = ${rampLength} m | W = ${weight.toFixed(
      1
    )} N, mg sinθ = ${mgSin.toFixed(1)} N, mg cosθ = R = ${mgCos.toFixed(1)} N, F_f = ${actualFriction.toFixed(
      1
    )} N, F_net = ${netForce.toFixed(1)} N, a = ${accel.toFixed(2)} m/s² (${
      isAccelerating ? 'Accelerating' : 'Static'
    }) | At s = ${clampedDist.toFixed(2)} m: GPE = ${currentGPE.toFixed(1)} J, KE = ${currentKE.toFixed(
      1
    )} J, Thermal (Work vs Friction) = ${workAgainstFriction.toFixed(1)} J, Total E = ${totalInitialEnergy.toFixed(1)} J, v = ${currentSpeed.toFixed(
      2
    )} m/s`;

  const askIncline = (id: string, title: string, snippet: string, conceptKey = 'inclined-plane') => {
    const payload: AskContext = {
      id: `incline-${id}`,
      topicId: 'forces-moments-energy',
      title,
      snippet,
      sourceType: 'simulation',
      extraContext: buildInclineContext(),
      conceptKey,
    };
    onAsk(payload);
  };

  // ==================== TAB 2: MOMENTS & ANGLED FORCE STATE ====================
  const [beamMass, setBeamMass] = useState<number>(4);
  const [pivotOffsetEnabled, setPivotOffsetEnabled] = useState<boolean>(false);
  const [cogOffset, setCogOffset] = useState<number>(0.4); // CoG position relative to pivot (+ right, - left) in m
  const [m1, setM1] = useState<number>(6);
  const [d1, setD1] = useState<number>(1.2); // left distance from pivot (m)
  const [f2, setF2] = useState<number>(75); // right applied force (N)
  const [d2, setD2] = useState<number>(1.4); // right distance from pivot (m)
  const [phiDeg, setPhiDeg] = useState<number>(60); // angle between F2 and beam (30..90 deg)

  const activeCogOffset = pivotOffsetEnabled ? cogOffset : 0;
  const wBeam = beamMass * G;
  const w1 = m1 * G;
  const phiRad = (phiDeg * Math.PI) / 180;
  const dPerp = d2 * Math.sin(phiRad);

  // Moments around pivot (clockwise positive)
  const mLeftAcw = w1 * d1;
  const mRightCw = f2 * dPerp;
  const mBeamCw = activeCogOffset > 0 ? wBeam * activeCogOffset : 0;
  const mBeamAcw = activeCogOffset < 0 ? wBeam * Math.abs(activeCogOffset) : 0;

  const totalCw = mRightCw + mBeamCw;
  const totalAcw = mLeftAcw + mBeamAcw;
  const netMoment = totalCw - totalAcw;
  const isEquilibrium = Math.abs(netMoment) < 0.5;

  // Pivot vertical upward reaction force (for vertical balance)
  const pivotReactionUp = w1 + wBeam + f2 * Math.sin(phiRad);
  const pivotReactionHoriz = f2 * Math.cos(phiRad);

  // Visual beam tilt angle (locks to 0 in equilibrium)
  const beamTiltDeg = isEquilibrium ? 0 : Math.tanh(netMoment / 35) * 14;

  const handleAutoBalance = () => {
    // Solve f2 * dPerp + mBeamCw = mLeftAcw + mBeamAcw => f2 = (mLeftAcw + mBeamAcw - mBeamCw) / dPerp
    const requiredRightMoment = totalAcw - mBeamCw;
    if (dPerp > 0.05) {
      const idealF2 = Math.min(180, Math.max(5, requiredRightMoment / dPerp));
      setF2(Math.round(idealF2 * 10) / 10);
    }
  };

  const buildMomentsContext = () =>
    `[Live Principle of Moments Lab] Left mass m₁ = ${m1} kg (W₁ = ${w1.toFixed(1)} N) at d₁ = ${d1.toFixed(
      2
    )} m | Beam mass = ${beamMass} kg (W_beam = ${wBeam.toFixed(1)} N), CoG offset from pivot = ${activeCogOffset.toFixed(
      2
    )} m | Right Force F₂ = ${f2.toFixed(1)} N at d₂ = ${d2.toFixed(2)} m, angle φ = ${phiDeg}° (d⊥ = d₂ sinφ = ${dPerp.toFixed(
      3
    )} m) | ΣM_cw = ${totalCw.toFixed(2)} N m, ΣM_acw = ${totalAcw.toFixed(2)} N m, Net Moment = ${netMoment.toFixed(
      2
    )} N m (${isEquilibrium ? 'EQUILIBRIUM' : netMoment > 0 ? 'Tilting Clockwise' : 'Tilting Anticlockwise'}) | Pivot Upward Reaction Rp = ${pivotReactionUp.toFixed(
      1
    )} N`;

  const askMoments = (id: string, title: string, snippet: string, conceptKey = 'moments') => {
    const payload: AskContext = {
      id: `moments-${id}`,
      topicId: 'forces-moments-energy',
      title,
      snippet,
      sourceType: 'simulation',
      extraContext: buildMomentsContext(),
      conceptKey,
    };
    onAsk(payload);
  };

  // ==================== SVG GEOMETRY: INCLINED PLANE ====================
  const incW = 640;
  const incH = 340;
  const baseRightX = 560;
  const baseY = 295;
  const rampPixelLen = 380;
  const topX = baseRightX - rampPixelLen * Math.cos(slopeRad);
  const topY = baseY - rampPixelLen * Math.sin(slopeRad);

  // Block position along ramp (leave small margins at top & bottom)
  const fracS = rampLength > 0 ? clampedDist / rampLength : 0;
  const usableStart = 38;
  const usableEnd = rampPixelLen - 42;
  const posAlongPx = usableStart + fracS * (usableEnd - usableStart);

  // Unit vectors along ramp: down-slope (ux, uy), normal-up (nx, ny)
  const downUx = Math.cos(slopeRad);
  const downUy = Math.sin(slopeRad);
  const normUx = Math.sin(slopeRad);
  const normUy = -Math.cos(slopeRad);

  const blockHalfH = 22;
  const blockCx = topX + posAlongPx * downUx + blockHalfH * normUx;
  const blockCy = topY + posAlongPx * downUy + blockHalfH * normUy;

  // Force arrow length scale (normalize cleanly to max 86px for weight)
  const fScale = 82 / Math.max(weight, 10);
  const wLen = weight * fScale;
  const rLen = normalR * fScale;
  const sinLen = mgSin * fScale;
  const cosLen = mgCos * fScale;
  const ffLen = actualFriction * fScale;
  const fnetLen = netForce * fScale;

  const gpePct = totalInitialEnergy > 0 ? (currentGPE / totalInitialEnergy) * 100 : 100;
  const kePct = totalInitialEnergy > 0 ? (currentKE / totalInitialEnergy) * 100 : 0;
  const thermalPct = totalInitialEnergy > 0 ? (workAgainstFriction / totalInitialEnergy) * 100 : 0;

  // ==================== SVG GEOMETRY: MOMENTS BEAM ====================
  const momW = 640;
  const momH = 340;
  const pivX = 320;
  const pivY = 175;
  const pxPerM = 125; // 1.8m -> 225px left/right from pivot

  // Coordinates in beam local frame (pivot at 0,0)
  const leftForceX = -d1 * pxPerM;
  const rightForceX = d2 * pxPerM;
  const cogLocalX = activeCogOffset * pxPerM;

  // Angled F2 direction in beam frame
  const f2ArrowLen = 74;
  const f2DirX = Math.cos(phiRad);
  const f2DirY = Math.sin(phiRad);
  const tFoot = -(rightForceX * f2DirX);
  const footX = rightForceX + tFoot * f2DirX;
  const footY = tFoot * f2DirY;

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header + Segmented Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5DEC9] bg-white px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Scale className="h-5 w-5 text-[#D9531E]" strokeWidth={1.6} />
            <h2 className="font-editorial text-xl font-semibold tracking-tight text-[#1C1917]">
              力學、力矩與能量實驗室 Forces, Moments &amp; Energy Lab
            </h2>
            <span className="rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C857B]">
              WPH11 · Mechanics
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6359]">
            切換斜面受力與力矩平衡模型，點擊任何力箭頭、垂直距離線或能量條向 AI 提問。
          </p>
        </div>

        <div className="inline-flex rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('incline')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'incline'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" strokeWidth={1.7} />
            斜面受力與能量
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('moments')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'moments'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" strokeWidth={1.7} />
            力矩平衡與垂直距離
          </button>
        </div>
      </div>

      {/* ==================== TAB 1 VIEW: INCLINED PLANE ==================== */}
      {activeTab === 'incline' ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left: SVG + Energy Conservation Bar */}
          <div className="space-y-4 xl:col-span-8">
            <div className="overflow-hidden rounded-sm border border-[#E5DEC9] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
                    斜面自由體受力圖 · Free-Body Diagram (FBD)
                  </span>
                  <button
                    type="button"
                    data-askable="true"
                    onClick={() =>
                      askIncline(
                        'status-badge',
                        isAccelerating ? '加速下滑狀態 Accelerating' : '靜止平衡狀態 Static',
                        isAccelerating
                          ? `因 mg sinθ (${mgSin.toFixed(1)} N) > 最大靜摩擦力 μmg cosθ (${maxFriction.toFixed(
                              1
                            )} N)，物體以 a = ${accel.toFixed(2)} m/s² 加速下滑！`
                          : `因 mg sinθ (${mgSin.toFixed(1)} N) ≤ μmg cosθ (${maxFriction.toFixed(
                              1
                            )} N)（即 tanθ ≤ μ），靜摩擦力剛好抵消下滑力，物體保持靜止！`,
                        'inclined-plane'
                      )
                    }
                    className={`group inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-[11px] font-medium transition ${
                      isAccelerating
                        ? 'border-[#D9531E] bg-[#FBF4EE] text-[#D9531E] hover:bg-[#D9531E] hover:text-[#FAF8F4]'
                        : 'border-[#2D5A43] bg-[#F1F6F3] text-[#2D5A43] hover:bg-[#2D5A43] hover:text-[#FAF8F4]'
                    }`}
                  >
                    {isAccelerating ? '加速下滑 Accelerating' : '靜止 Static'}
                    <span className="text-[10px] opacity-75">↗</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isAccelerating}
                    onClick={() => {
                      if (clampedDist >= rampLength - 0.02) {
                        setSlideDist(0);
                        setIsSliding(true);
                      } else {
                        setIsSliding((s) => !s);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#1C1917] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#D9531E] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSliding ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isSliding ? '暫停' : clampedDist >= rampLength - 0.02 ? '重滑' : '釋放下滑'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSliding(false);
                      setSlideDist(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-sm border border-[#D6CEBC] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] transition hover:border-[#1C1917]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    重置
                  </button>
                </div>
              </div>

              <svg viewBox={`0 0 ${incW} ${incH}`} className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]">
                <defs>
                  <marker id="inc-oxblood" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#9B2C2C" />
                  </marker>
                  <marker id="inc-brass" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#9A7228" />
                  </marker>
                  <marker id="inc-stone" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#6B6359" />
                  </marker>
                  <marker id="inc-navy" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#1E3A5F" />
                  </marker>
                  <marker id="inc-hermes" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#D9531E" />
                  </marker>
                </defs>

                {/* Subtle archival grid lines */}
                {[80, 140, 200, 260].map((gy) => (
                  <line key={gy} x1="30" y1={gy} x2={incW - 30} y2={gy} stroke="#EDE7DA" strokeDasharray="3 3" />
                ))}

                {/* Ground line */}
                <line x1="30" y1={baseY} x2={incW - 30} y2={baseY} stroke="#1C1917" strokeWidth="1.6" />

                {/* Inclined Ramp Triangle */}
                <polygon
                  points={`${topX},${topY} ${baseRightX},${baseY} ${topX},${baseY}`}
                  fill="#F3EFE7"
                  stroke="#A89C84"
                  strokeWidth="1.8"
                />

                {/* Height dimension line */}
                <line x1={topX - 18} y1={topY} x2={topX - 18} y2={baseY} stroke="#8C857B" strokeWidth="1.2" strokeDasharray="3 3" />
                <text x={topX - 24} y={(topY + baseY) / 2 + 4} textAnchor="end" fill="#6B6359" fontSize="11" fontFamily="monospace">
                  H={totalHeight.toFixed(1)}m
                </text>

                {/* Slope angle arc at bottom-right */}
                <path
                  d={`M ${baseRightX - 52} ${baseY} A 52 52 0 0 1 ${baseRightX - 52 * Math.cos(slopeRad)} ${
                    baseY - 52 * Math.sin(slopeRad)
                  }`}
                  fill="none"
                  stroke="#9A7228"
                  strokeWidth="1.6"
                />
                <text x={baseRightX - 70} y={baseY - 12} fill="#9A7228" fontSize="12" fontWeight="700" fontFamily="monospace">
                  θ={slopeDeg}°
                </text>

                {/* Sliding Block */}
                <g transform={`translate(${blockCx}, ${blockCy}) rotate(${slopeDeg})`}>
                  <rect
                    x="-28"
                    y="-22"
                    width="56"
                    height="44"
                    rx="2"
                    fill="#FAF8F4"
                    stroke="#1C1917"
                    strokeWidth="1.8"
                  />
                  <text x="0" y="4" textAnchor="middle" fill="#1C1917" fontSize="11" fontWeight="700" fontFamily="monospace">
                    {mass}kg
                  </text>
                </g>

                {/* Decomposition dashed lines for mg -> mg cos + mg sin */}
                <line
                  x1={blockCx}
                  y1={blockCy + wLen}
                  x2={blockCx - cosLen * normUx}
                  y2={blockCy - cosLen * normUy}
                  stroke="#CFC5AE"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <line
                  x1={blockCx}
                  y1={blockCy + wLen}
                  x2={blockCx + sinLen * downUx}
                  y2={blockCy + sinLen * downUy}
                  stroke="#CFC5AE"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />

                {/* 1. Weight mg (straight down - Oxblood) */}
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    askIncline(
                      'vec-mg',
                      '重力 Weight (W = mg)',
                      `W = mg = ${mass} × 9.81 = ${weight.toFixed(1)} N，永遠垂直指向地心！在斜面上須分解為平行斜面的 mg sinθ 與垂直斜面的 mg cosθ。`
                    )
                  }
                >
                  <line
                    x1={blockCx}
                    y1={blockCy}
                    x2={blockCx}
                    y2={blockCy + wLen}
                    stroke="#9B2C2C"
                    strokeWidth="2.6"
                    markerEnd="url(#inc-oxblood)"
                  />
                  <text x={blockCx + 6} y={blockCy + wLen + 4} fill="#9B2C2C" fontSize="11" fontWeight="700" fontFamily="monospace">
                    mg={weight.toFixed(1)}N
                  </text>
                </g>

                {/* 2. Perpendicular Component mg cosθ (into ramp - Stone) */}
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    askIncline(
                      'vec-mgcos',
                      '重力垂直分量 mg cosθ',
                      `mg cosθ = ${mgCos.toFixed(1)} N，垂直壓向斜面，大小剛好等於斜面給物體的支持力 R。`
                    )
                  }
                >
                  <line
                    x1={blockCx}
                    y1={blockCy}
                    x2={blockCx - cosLen * normUx}
                    y2={blockCy - cosLen * normUy}
                    stroke="#6B6359"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                    markerEnd="url(#inc-stone)"
                  />
                  <text
                    x={blockCx - cosLen * normUx - 8}
                    y={blockCy - cosLen * normUy + 12}
                    textAnchor="end"
                    fill="#6B6359"
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    mg cosθ={mgCos.toFixed(1)}N
                  </text>
                </g>

                {/* 3. Parallel Component mg sinθ (down slope - Warm Brass) */}
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    askIncline(
                      'vec-mgsin',
                      '重力平行分量 mg sinθ (Down-slope Component)',
                      `mg sinθ = ${mgSin.toFixed(1)} N，沿斜面向下，是驅動物體下滑的分力！為何用 sinθ？因斜面傾角 θ 等於重力與法線的夾角。`
                    )
                  }
                >
                  <line
                    x1={blockCx}
                    y1={blockCy}
                    x2={blockCx + sinLen * downUx}
                    y2={blockCy + sinLen * downUy}
                    stroke="#9A7228"
                    strokeWidth="2.2"
                    strokeDasharray="4 2"
                    markerEnd="url(#inc-brass)"
                  />
                  <text
                    x={blockCx + sinLen * downUx + 8}
                    y={blockCy + sinLen * downUy + 4}
                    fill="#9A7228"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    mg sinθ={mgSin.toFixed(1)}N
                  </text>
                </g>

                {/* 4. Normal Reaction R (perpendicular out of ramp - Prussian Navy) */}
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    askIncline(
                      'vec-normal',
                      '正向支持力 Normal Reaction Force (R)',
                      `R = mg cosθ = ${normalR.toFixed(1)} N，垂直斜面向上。注意：R 不是總是等於 mg，斜面越陡 cosθ 越小，R 也越小！`
                    )
                  }
                >
                  <line
                    x1={blockCx}
                    y1={blockCy}
                    x2={blockCx + rLen * normUx}
                    y2={blockCy + rLen * normUy}
                    stroke="#1E3A5F"
                    strokeWidth="2.6"
                    markerEnd="url(#inc-navy)"
                  />
                  <text
                    x={blockCx + rLen * normUx + 6}
                    y={blockCy + rLen * normUy - 4}
                    fill="#1E3A5F"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    R={normalR.toFixed(1)}N
                  </text>
                </g>

                {/* 5. Friction Ff (up slope - Oxblood) */}
                {actualFriction > 0.05 && (
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      askIncline(
                        'vec-friction',
                        '摩擦力 Friction (F_f)',
                        `目前摩擦力 F_f = ${actualFriction.toFixed(1)} N，沿斜面向上阻礙滑動。最大摩擦力 μR = ${maxFriction.toFixed(
                          1
                        )} N。滑動時對摩擦力作功會轉化為內能（熱能）！`
                      )
                    }
                  >
                    <line
                      x1={blockCx}
                      y1={blockCy}
                      x2={blockCx - ffLen * downUx}
                      y2={blockCy - ffLen * downUy}
                      stroke="#9B2C2C"
                      strokeWidth="2.4"
                      markerEnd="url(#inc-oxblood)"
                    />
                    <text
                      x={blockCx - ffLen * downUx - 6}
                      y={blockCy - ffLen * downUy - 8}
                      textAnchor="end"
                      fill="#9B2C2C"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      F_f={actualFriction.toFixed(1)}N
                    </text>
                  </g>
                )}

                {/* 6. Net Force F_net (offset slightly above block along slope when accelerating - Hermes Orange) */}
                {isAccelerating && fnetLen > 4 && (
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      askIncline(
                        'vec-fnet',
                        '淨力 Net Force (F_net = mg sinθ − F_f)',
                        `沿斜面淨力 F_net = ${netForce.toFixed(1)} N，根據牛頓第二定律 a = F_net / m = ${accel.toFixed(2)} m/s²！`
                      )
                    }
                  >
                    <line
                      x1={blockCx + 34 * normUx}
                      y1={blockCy + 34 * normUy}
                      x2={blockCx + 34 * normUx + fnetLen * downUx}
                      y2={blockCy + 34 * normUy + fnetLen * downUy}
                      stroke="#D9531E"
                      strokeWidth="2.8"
                      markerEnd="url(#inc-hermes)"
                    />
                    <text
                      x={blockCx + 34 * normUx + fnetLen * downUx + 6}
                      y={blockCy + 34 * normUy + fnetLen * downUy - 4}
                      fill="#D9531E"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      F_net={netForce.toFixed(1)}N
                    </text>
                  </g>
                )}
              </svg>

              {/* Position Scrubber */}
              <div className="mt-3 flex items-center gap-3 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-3.5 py-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6359]">下滑距離 s</span>
                <input
                  type="range"
                  min={0}
                  max={rampLength}
                  step={0.05}
                  disabled={!isAccelerating}
                  value={clampedDist}
                  onChange={(e) => {
                    setIsSliding(false);
                    setSlideDist(parseFloat(e.target.value));
                  }}
                  className="flex-1 cursor-pointer disabled:opacity-40"
                />
                <span className="w-28 text-right font-mono text-xs font-semibold text-[#1C1917]">
                  {clampedDist.toFixed(2)} / {rampLength.toFixed(1)} m
                </span>
              </div>
            </div>

            {/* Live Energy Conservation Visual */}
            <div className="rounded-sm border border-[#E5DEC9] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    askIncline(
                      'energy-conservation',
                      '能量守恆 Conservation of Energy',
                      `總能量保持不變：GPE (${currentGPE.toFixed(1)} J) + KE (${currentKE.toFixed(
                        1
                      )} J) + 克服摩擦力作功/熱能 (${workAgainstFriction.toFixed(1)} J) = ${totalInitialEnergy.toFixed(1)} J！`,
                      'work-energy'
                    )
                  }
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] transition hover:text-[#D9531E]"
                >
                  <Zap className="h-4 w-4 text-[#9A7228]" strokeWidth={1.7} />
                  即時能量守恆圖 Live Energy Conservation（總能 = {totalInitialEnergy.toFixed(1)} J）
                  <span className="text-[10px] font-normal uppercase tracking-[0.12em] text-[#8C857B] transition group-hover:text-[#D9531E]">
                    Ask ↗
                  </span>
                </button>
                <span className="font-mono text-[11px] text-[#6B6359]">
                  Loss in GPE = Gain in KE + Work Done Against Friction
                </span>
              </div>

              {/* Combined Stacked Bar */}
              <div className="mb-3 flex h-4 w-full overflow-hidden rounded-sm border border-[#E5DEC9] bg-[#F3EFE7]">
                <div
                  style={{ width: `${gpePct}%` }}
                  className="bg-[#1E3A5F] transition-all duration-75"
                  title={`GPE: ${currentGPE.toFixed(1)} J`}
                />
                <div
                  style={{ width: `${kePct}%` }}
                  className="bg-[#2D5A43] transition-all duration-75"
                  title={`KE: ${currentKE.toFixed(1)} J`}
                />
                <div
                  style={{ width: `${thermalPct}%` }}
                  className="bg-[#9A7228] transition-all duration-75"
                  title={`Thermal: ${workAgainstFriction.toFixed(1)} J`}
                />
              </div>

              {/* 3 Clickable Individual Energy Bars */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    askIncline(
                      'bar-gpe',
                      '重力勢能 GPE = mgh',
                      `當前高度 h = ${currentHeight.toFixed(2)} m，GPE = ${currentGPE.toFixed(1)} J (${gpePct.toFixed(0)}%)。`,
                      'work-energy'
                    )
                  }
                  className="group rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-3 text-left transition hover:border-[#D9531E]"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#1E3A5F]">
                    <span className="font-medium">重力勢能 GPE</span>
                    <span className="font-mono font-semibold">{currentGPE.toFixed(1)} J</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#E5DEC9]">
                    <div style={{ width: `${gpePct}%` }} className="h-full bg-[#1E3A5F]" />
                  </div>
                </button>

                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    askIncline(
                      'bar-ke',
                      '動能 KE = ½mv²',
                      `當前速率 v = ${currentSpeed.toFixed(2)} m/s，KE = ${currentKE.toFixed(1)} J (${kePct.toFixed(0)}%)。`,
                      'work-energy'
                    )
                  }
                  className="group rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-3 text-left transition hover:border-[#D9531E]"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#2D5A43]">
                    <span className="font-medium">動能 KE</span>
                    <span className="font-mono font-semibold">{currentKE.toFixed(1)} J</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#E5DEC9]">
                    <div style={{ width: `${kePct}%` }} className="h-full bg-[#2D5A43]" />
                  </div>
                </button>

                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    askIncline(
                      'bar-thermal',
                      '摩擦力作功 / 熱能 Work Done Against Friction',
                      `W_f = F_f × s = ${actualFriction.toFixed(1)} × ${clampedDist.toFixed(2)} = ${workAgainstFriction.toFixed(
                        1
                      )} J (${thermalPct.toFixed(0)}%)，轉化為斜面與物塊的熱能。`,
                      'work-energy'
                    )
                  }
                  className="group rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-3 text-left transition hover:border-[#D9531E]"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#9A7228]">
                    <span className="font-medium">熱能 Thermal (F_f·s)</span>
                    <span className="font-mono font-semibold">{workAgainstFriction.toFixed(1)} J</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#E5DEC9]">
                    <div style={{ width: `${thermalPct}%` }} className="h-full bg-[#9A7228]" />
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Controls + Clickable Force & Kinematics Cards */}
          <div className="space-y-4 xl:col-span-4">
            <div className="space-y-3.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-4">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
                <Sliders className="h-3.5 w-3.5 text-[#D9531E]" />
                斜面參數 Parameters
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-[#6B6359]">斜面傾角 Slope Angle (θ)</span>
                  <span className="font-mono font-semibold text-[#9A7228]">{slopeDeg}°</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={1}
                  value={slopeDeg}
                  onChange={(e) => setSlopeDeg(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-[#6B6359]">物體質量 Mass (m)</span>
                  <span className="font-mono font-semibold text-[#1C1917]">{mass} kg</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  value={mass}
                  onChange={(e) => setMass(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-[#6B6359]">摩擦係數 Friction Coeff (μ)</span>
                  <span className="font-mono font-semibold text-[#9B2C2C]">{mu.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.02}
                  value={mu}
                  onChange={(e) => setMu(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-[#6B6359]">斜面長度 Ramp Length (L)</span>
                  <span className="font-mono font-semibold text-[#2D5A43]">{rampLength.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  step={0.5}
                  value={rampLength}
                  onChange={(e) => setRampLength(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Live Clickable Readout Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  id: 'card-mgsin',
                  label: '平行分力 mg sinθ',
                  val: `${mgSin.toFixed(1)} N`,
                  color: 'text-[#9A7228]',
                  snippet: `mg sinθ = ${mass} × 9.81 × sin(${slopeDeg}°) = ${mgSin.toFixed(1)} N`,
                },
                {
                  id: 'card-mgcos',
                  label: '垂直分力 mg cosθ (=R)',
                  val: `${mgCos.toFixed(1)} N`,
                  color: 'text-[#1E3A5F]',
                  snippet: `mg cosθ = R = ${mass} × 9.81 × cos(${slopeDeg}°) = ${mgCos.toFixed(1)} N`,
                },
                {
                  id: 'card-ff',
                  label: '實際摩擦力 F_f',
                  val: `${actualFriction.toFixed(1)} N`,
                  color: 'text-[#9B2C2C]',
                  snippet: isAccelerating
                    ? `動摩擦力 F_f = μR = ${mu.toFixed(2)} × ${normalR.toFixed(1)} = ${actualFriction.toFixed(1)} N`
                    : `靜止時靜摩擦力等於下滑力 mg sinθ = ${actualFriction.toFixed(1)} N（小於最大靜摩擦 ${maxFriction.toFixed(1)} N）`,
                },
                {
                  id: 'card-accel',
                  label: '加速度 a',
                  val: `${accel.toFixed(2)} m/s²`,
                  color: 'text-[#D9531E]',
                  snippet: isAccelerating
                    ? `a = g(sinθ − μcosθ) = ${accel.toFixed(2)} m/s²（注意：質量 m 會相消！），滑到底部需時 ${totalSlideTime.toFixed(2)} s。`
                    : `合力為零，加速度 a = 0 m/s²。`,
                },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-askable="true"
                  onClick={() => askIncline(c.id, c.label, c.snippet)}
                  className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                    <span>{c.label}</span>
                    <span className="transition group-hover:text-[#D9531E]">↗</span>
                  </div>
                  <div className={`mt-1.5 font-mono text-base font-semibold ${c.color}`}>{c.val}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ==================== TAB 2 VIEW: PRINCIPLE OF MOMENTS ==================== */
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left: Beam SVG */}
          <div className="space-y-4 xl:col-span-8">
            <div className="overflow-hidden rounded-sm border border-[#E5DEC9] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
                    均勻橫樑力矩平衡模型 · Principle of Moments
                  </span>
                  <button
                    type="button"
                    data-askable="true"
                    onClick={() =>
                      askMoments(
                        'eq-status',
                        isEquilibrium ? '力矩平衡 Equilibrium!' : '非平衡狀態 Net Moment ≠ 0',
                        isEquilibrium
                          ? `ΣM_cw (${totalCw.toFixed(1)} N m) ≈ ΣM_acw (${totalAcw.toFixed(
                              1
                            )} N m)，滿足力矩原理，橫樑保持水平靜止平衡！`
                          : `目前淨力矩為 ${netMoment.toFixed(1)} N m，橫樑向${
                              netMoment > 0 ? '順時針 (右)' : '逆時針 (左)'
                            }方向傾側。`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-[11px] font-medium transition ${
                      isEquilibrium
                        ? 'border-[#2D5A43] bg-[#F1F6F3] text-[#2D5A43] hover:bg-[#2D5A43] hover:text-[#FAF8F4]'
                        : 'border-[#9A7228] bg-[#FBF6EC] text-[#9A7228] hover:bg-[#9A7228] hover:text-[#FAF8F4]'
                    }`}
                  >
                    {isEquilibrium ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        平衡 Equilibrium
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {netMoment > 0 ? '順時針傾側 CW Tilt' : '逆時針傾側 ACW Tilt'}
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAutoBalance}
                  className="rounded-sm bg-[#1C1917] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#D9531E]"
                >
                  自動配平 F₂ Auto-Balance
                </button>
              </div>

              <svg viewBox={`0 0 ${momW} ${momH}`} className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]">
                <defs>
                  <marker id="mom-oxblood" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#9B2C2C" />
                  </marker>
                  <marker id="mom-brass" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#9A7228" />
                  </marker>
                  <marker id="mom-navy" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#1E3A5F" />
                  </marker>
                  <marker id="mom-forest" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#2D5A43" />
                  </marker>
                </defs>

                {/* Subtle archival horizontal guidelines */}
                {[75, 175, 240].map((gy) => (
                  <line key={gy} x1="40" y1={gy} x2={momW - 40} y2={gy} stroke="#EDE7DA" strokeDasharray="3 3" />
                ))}

                {/* Ground */}
                <line x1="40" y1="295" x2={momW - 40} y2="295" stroke="#1C1917" strokeWidth="1.6" />

                {/* Pivot Triangle Stand */}
                <polygon
                  points={`${pivX},${pivY + 8} ${pivX - 24},295 ${pivX + 24},295`}
                  fill="#F3EFE7"
                  stroke="#1C1917"
                  strokeWidth="1.8"
                />

                {/* Pivot Upward Reaction Force Rp */}
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    askMoments(
                      'vec-rp',
                      '支點向上支持力 Pivot Reaction Force (R_p)',
                      `平衡時向上總力 = 向下總力：R_p = W₁ + W_beam + F₂ sinφ = ${pivotReactionUp.toFixed(
                        1
                      )} N。為何取支點作轉軸算力矩？因為 R_p 通過支點，垂直距離為 0，力矩為 0！`
                    )
                  }
                >
                  <line
                    x1={pivX}
                    y1={pivY + 8}
                    x2={pivX}
                    y2={pivY - 62}
                    stroke="#2D5A43"
                    strokeWidth="2.6"
                    markerEnd="url(#mom-forest)"
                  />
                  <text x={pivX + 8} y={pivY - 54} fill="#2D5A43" fontSize="11" fontWeight="700" fontFamily="monospace">
                    Rₚ={pivotReactionUp.toFixed(1)}N
                  </text>
                </g>

                {/* Rotatable Beam & Forces Group centered on Pivot */}
                <g
                  transform={`translate(${pivX}, ${pivY}) rotate(${beamTiltDeg})`}
                  style={{ transition: 'transform 220ms ease-out' }}
                >
                  {/* Uniform Beam Bar (shifted slightly if CoG offset) */}
                  <rect
                    x={cogLocalX - 245}
                    y="-8"
                    width="490"
                    height="16"
                    rx="2"
                    fill="#F3EFE7"
                    stroke={isEquilibrium ? '#2D5A43' : '#1C1917'}
                    strokeWidth="1.8"
                  />

                  {/* Ruler ticks relative to pivot */}
                  {[-1.5, -1.0, -0.5, 0.5, 1.0, 1.5].map((mVal) => (
                    <g key={mVal}>
                      <line x1={mVal * pxPerM} y1="-8" x2={mVal * pxPerM} y2="-2" stroke="#A89C84" strokeWidth="1" />
                      <text x={mVal * pxPerM} y="-13" textAnchor="middle" fill="#8C857B" fontSize="9" fontFamily="monospace">
                        {Math.abs(mVal)}m
                      </text>
                    </g>
                  ))}

                  {/* Left Mass m1 + Weight arrow */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      askMoments(
                        'vec-w1',
                        '左側物體重力 W₁ 與逆時針力矩',
                        `W₁ = m₁g = ${w1.toFixed(1)} N，距支點 d₁ = ${d1.toFixed(2)} m，產生逆時針力矩 = ${mLeftAcw.toFixed(
                          2
                        )} N m。`
                      )
                    }
                  >
                    <rect x={leftForceX - 16} y="-34" width="32" height="26" rx="2" fill="#1E3A5F" stroke="#1C1917" strokeWidth="1.4" />
                    <text x={leftForceX} y="-18" textAnchor="middle" fill="#FAF8F4" fontSize="10" fontWeight="700" fontFamily="monospace">
                      {m1}kg
                    </text>
                    <line
                      x1={leftForceX}
                      y1="8"
                      x2={leftForceX}
                      y2="78"
                      stroke="#1E3A5F"
                      strokeWidth="2.6"
                      markerEnd="url(#mom-navy)"
                    />
                    <text x={leftForceX} y="94" textAnchor="middle" fill="#1E3A5F" fontSize="11" fontWeight="700" fontFamily="monospace">
                      W₁={w1.toFixed(1)}N
                    </text>
                    {/* d1 bracket */}
                    <line x1={leftForceX} y1="-44" x2="0" y2="-44" stroke="#1E3A5F" strokeWidth="1.2" strokeDasharray="3 2" />
                    <text x={leftForceX / 2} y="-49" textAnchor="middle" fill="#1E3A5F" fontSize="10" fontFamily="monospace">
                      d₁ = {d1.toFixed(2)} m
                    </text>
                  </g>

                  {/* Beam Self-Weight at CoG */}
                  {beamMass > 0 && (
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        askMoments(
                          'vec-wbeam',
                          '橫樑自重 W_beam（作用於重心 CoG）',
                          pivotOffsetEnabled && Math.abs(activeCogOffset) > 0.01
                            ? `支點偏移後，重心 CoG 距離支點 ${Math.abs(activeCogOffset).toFixed(
                                2
                              )} m，橫樑自重 ${wBeam.toFixed(1)} N 會產生 ${(wBeam * Math.abs(activeCogOffset)).toFixed(
                                2
                              )} N m 的${activeCogOffset > 0 ? '順時針' : '逆時針'}力矩！這是 WPH11 經典考題陷阱。`
                            : `支點正好在均勻橫樑的重心 CoG，所以橫樑自重 ${wBeam.toFixed(
                                1
                              )} N 通過支點（d = 0），不產生力矩！試試開啟「偏移支點」觀察變化。`
                        )
                      }
                    >
                      <circle cx={cogLocalX} cy="0" r="4.5" fill="#9B2C2C" stroke="#FCFBF8" strokeWidth="1.2" />
                      <line
                        x1={cogLocalX}
                        y1="8"
                        x2={cogLocalX}
                        y2="60"
                        stroke="#9B2C2C"
                        strokeWidth="2.4"
                        markerEnd="url(#mom-oxblood)"
                      />
                      <text
                        x={cogLocalX}
                        y="74"
                        textAnchor="middle"
                        fill="#9B2C2C"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        W_beam={wBeam.toFixed(1)}N
                      </text>
                    </g>
                  )}

                  {/* Right Angled Force F2 + Extended Line of Action + Perpendicular Distance d⊥ */}
                  <g>
                    {/* Extended Line of Action */}
                    <line
                      x1={rightForceX - 180 * f2DirX}
                      y1={-180 * f2DirY}
                      x2={rightForceX + 100 * f2DirX}
                      y2={100 * f2DirY}
                      stroke="#9A7228"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                      opacity="0.55"
                    />

                    {/* Perpendicular distance d⊥ from pivot (0,0) to Line of Action (footX, footY) */}
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        askMoments(
                          'perp-dist',
                          '垂直距離 d⊥ = d₂ sinφ (Perpendicular Distance)',
                          `力矩定義為 M = F × d⊥，必須是「支點到力作用線的垂直距離」！這裡 d⊥ = ${d2.toFixed(
                            2
                          )} × sin(${phiDeg}°) = ${dPerp.toFixed(3)} m（橘紅虛線，與作用線成 90°）。`
                        )
                      }
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2={footX}
                        y2={footY}
                        stroke="#D9531E"
                        strokeWidth="2.2"
                        strokeDasharray="5 3"
                      />
                      {/* Right-angle square marker at (footX, footY) */}
                      {(() => {
                        const perpLen = Math.hypot(footX, footY) || 1;
                        const uxP = -footX / perpLen; // toward pivot
                        const uyP = -footY / perpLen;
                        const s = 9;
                        const p1x = footX + uxP * s;
                        const p1y = footY + uyP * s;
                        const p2x = p1x + f2DirX * s;
                        const p2y = p1y + f2DirY * s;
                        const p3x = footX + f2DirX * s;
                        const p3y = footY + f2DirY * s;
                        return (
                          <polyline
                            points={`${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y}`}
                            fill="none"
                            stroke="#D9531E"
                            strokeWidth="1.5"
                          />
                        );
                      })()}
                      <rect
                        x={footX / 2 - 42}
                        y={footY / 2 - 18}
                        width="84"
                        height="17"
                        rx="2"
                        fill="#FCFBF8"
                        stroke="#D9531E"
                        strokeWidth="1"
                      />
                      <text
                        x={footX / 2}
                        y={footY / 2 - 6}
                        textAnchor="middle"
                        fill="#D9531E"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        d⊥={dPerp.toFixed(2)}m
                      </text>
                    </g>

                    {/* d2 along beam bracket */}
                    <line x1="0" y1="-44" x2={rightForceX} y2="-44" stroke="#9A7228" strokeWidth="1.2" strokeDasharray="3 2" />
                    <text x={rightForceX / 2} y="-49" textAnchor="middle" fill="#9A7228" fontSize="10" fontFamily="monospace">
                      d₂ = {d2.toFixed(2)} m
                    </text>

                    {/* Angle phi arc */}
                    <path
                      d={`M ${rightForceX + 28} 0 A 28 28 0 0 1 ${rightForceX + 28 * f2DirX} ${28 * f2DirY}`}
                      fill="none"
                      stroke="#9A7228"
                      strokeWidth="1.5"
                    />
                    <text x={rightForceX + 34} y={16} fill="#9A7228" fontSize="10" fontFamily="monospace" fontWeight="600">
                      φ={phiDeg}°
                    </text>

                    {/* Force F2 arrow */}
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        askMoments(
                          'vec-f2',
                          '右側斜拉力 F₂ 與順時針力矩',
                          `F₂ = ${f2.toFixed(1)} N 與橫樑成 φ = ${phiDeg}°，順時針力矩 M₂ = F₂ d₂ sinφ = ${mRightCw.toFixed(
                            2
                          )} N m。`
                        )
                      }
                    >
                      <line
                        x1={rightForceX}
                        y1="0"
                        x2={rightForceX + f2ArrowLen * f2DirX}
                        y2={f2ArrowLen * f2DirY}
                        stroke="#9A7228"
                        strokeWidth="2.8"
                        markerEnd="url(#mom-brass)"
                      />
                      <text
                        x={rightForceX + f2ArrowLen * f2DirX + 6}
                        y={f2ArrowLen * f2DirY + 12}
                        fill="#9A7228"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        F₂={f2.toFixed(0)}N
                      </text>
                    </g>
                  </g>

                  {/* Pivot Pin */}
                  <circle cx="0" cy="0" r="5" fill="#FAF8F4" stroke="#1C1917" strokeWidth="1.8" />
                </g>
              </svg>
            </div>

            {/* Live Clickable Moment Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMoments(
                    'sum-cw',
                    '順時針總力矩 ΣM_clockwise',
                    `ΣM_cw = F₂ d₂ sinφ${mBeamCw > 0 ? ' + W_beam·x_cog' : ''} = ${totalCw.toFixed(2)} N m。`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>ΣM 順時針</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#9A7228]">
                  {totalCw.toFixed(1)} <span className="text-[11px] font-normal text-[#8C857B]">N m</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMoments(
                    'sum-acw',
                    '逆時針總力矩 ΣM_anticlockwise',
                    `ΣM_acw = W₁ d₁${mBeamAcw > 0 ? ' + W_beam·|x_cog|' : ''} = ${totalAcw.toFixed(2)} N m。`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>ΣM 逆時針</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#1E3A5F]">
                  {totalAcw.toFixed(1)} <span className="text-[11px] font-normal text-[#8C857B]">N m</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMoments(
                    'net-moment',
                    '淨力矩 Net Moment',
                    `Net Moment = ΣM_cw − ΣM_acw = ${netMoment.toFixed(2)} N m。平衡條件要求合力為 0 且淨力矩為 0！`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>淨力矩 Net M</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div
                  className={`mt-1.5 font-mono text-base font-semibold ${
                    isEquilibrium ? 'text-[#2D5A43]' : 'text-[#9B2C2C]'
                  }`}
                >
                  {netMoment >= 0 ? '+' : ''}
                  {netMoment.toFixed(1)} <span className="text-[11px] font-normal text-[#8C857B]">N m</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMoments(
                    'pivot-reaction',
                    '支點向上支持力 Pivot Reaction R_p',
                    `垂直平衡：R_p = W₁ + W_beam + F₂ sinφ = ${pivotReactionUp.toFixed(
                      1
                    )} N（此外當 φ < 90° 時，支點還需提供水平分力 ${pivotReactionHoriz.toFixed(1)} N）。`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>支點支持力 Rₚ</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#2D5A43]">
                  {pivotReactionUp.toFixed(1)} <span className="text-[11px] font-normal text-[#8C857B]">N</span>
                </div>
              </button>
            </div>
          </div>

          {/* Right: Moments Controls */}
          <div className="space-y-3.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-4 xl:col-span-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
              <Sliders className="h-3.5 w-3.5 text-[#D9531E]" />
              力矩與支點設定 Parameters
            </div>

            {/* Left mass m1 & d1 */}
            <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] bg-white p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1E3A5F]">左側重物 Left Mass</div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">質量 m₁</span>
                  <span className="font-mono font-semibold text-[#1E3A5F]">{m1} kg ({w1.toFixed(1)} N)</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  step={0.5}
                  value={m1}
                  onChange={(e) => setM1(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">左距 d₁</span>
                  <span className="font-mono font-semibold text-[#1E3A5F]">{d1.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.8}
                  step={0.05}
                  value={d1}
                  onChange={(e) => setD1(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Right force F2, d2, angle phi */}
            <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] bg-white p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9A7228]">右側斜拉力 Right Angled Force</div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">施力大小 F₂</span>
                  <span className="font-mono font-semibold text-[#9A7228]">{f2.toFixed(1)} N</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={180}
                  step={1}
                  value={f2}
                  onChange={(e) => setF2(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">作用點距離 d₂</span>
                  <span className="font-mono font-semibold text-[#9A7228]">{d2.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1.8}
                  step={0.05}
                  value={d2}
                  onChange={(e) => setD2(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">夾角 Angle (φ)</span>
                  <span className="font-mono font-semibold text-[#D9531E]">
                    {phiDeg}° (d⊥={dPerp.toFixed(2)}m)
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={90}
                  step={1}
                  value={phiDeg}
                  onChange={(e) => setPhiDeg(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Beam self-weight & Pivot offset */}
            <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] bg-white p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B2C2C]">橫樑自重與支點偏移 CoG</span>
                <button
                  type="button"
                  onClick={() => setPivotOffsetEnabled((v) => !v)}
                  className={`rounded-sm border px-2 py-0.5 text-[10px] font-medium transition ${
                    pivotOffsetEnabled
                      ? 'border-[#9B2C2C] bg-[#9B2C2C] text-[#FAF8F4]'
                      : 'border-[#D6CEBC] bg-[#FAF8F4] text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  {pivotOffsetEnabled ? '偏移支點 ON' : '支點置中'}
                </button>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#6B6359]">橫樑質量 m_beam</span>
                  <span className="font-mono font-semibold text-[#9B2C2C]">{beamMass} kg ({wBeam.toFixed(1)} N)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={beamMass}
                  onChange={(e) => setBeamMass(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              {pivotOffsetEnabled && (
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#6B6359]">重心 CoG 位置（相對支點）</span>
                    <span className="font-mono font-semibold text-[#9B2C2C]">
                      {cogOffset >= 0 ? `+${cogOffset.toFixed(2)}` : cogOffset.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.6}
                    max={0.6}
                    step={0.05}
                    value={cogOffset}
                    onChange={(e) => setCogOffset(parseFloat(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InclinedPlaneMomentsLab;
