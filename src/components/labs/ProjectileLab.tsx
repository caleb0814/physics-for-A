import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Wind,
  Sliders,
  Compass,
} from 'lucide-react';
import type { LabProps, AskContext } from '../../types/physics';

interface DragSample {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const GRAVITY_PRESETS = [
  { label: '地球 Earth', value: 9.81 },
  { label: '月球 Moon', value: 1.62 },
  { label: '火星 Mars', value: 3.71 },
];

const DRAG_COEFF = 0.018; // m^-1 quadratic drag factor (c = 0.5 * rho * Cd * A / m)

function computeDragTrajectory(
  u: number,
  thetaRad: number,
  h0: number,
  g: number
): { samples: DragSample[]; flightTime: number; maxHeight: number; range: number } {
  const dt = 0.01;
  let t = 0;
  let x = 0;
  let y = h0;
  let vx = u * Math.cos(thetaRad);
  let vy = u * Math.sin(thetaRad);
  let maxHeight = h0;

  const samples: DragSample[] = [{ t, x, y, vx, vy }];
  const maxSteps = 4000;

  for (let i = 0; i < maxSteps; i++) {
    const speed = Math.hypot(vx, vy);
    const ax = -DRAG_COEFF * speed * vx;
    const ay = -g - DRAG_COEFF * speed * vy;

    // Midpoint (RK2) step for smooth curve
    const vxMid = vx + 0.5 * ax * dt;
    const vyMid = vy + 0.5 * ay * dt;
    const speedMid = Math.hypot(vxMid, vyMid);
    const axMid = -DRAG_COEFF * speedMid * vxMid;
    const ayMid = -g - DRAG_COEFF * speedMid * vyMid;

    const nextX = x + vxMid * dt;
    const nextY = y + vyMid * dt;
    const nextVx = vx + axMid * dt;
    const nextVy = vy + ayMid * dt;
    const nextT = t + dt;

    if (nextY > maxHeight) maxHeight = nextY;

    if (nextY <= 0 && nextT > 0) {
      const frac = y / (y - nextY || 1);
      const landT = t + frac * dt;
      const landX = x + frac * (nextX - x);
      const landVx = vx + frac * (nextVx - vx);
      const landVy = vy + frac * (nextVy - vy);
      samples.push({ t: landT, x: landX, y: 0, vx: landVx, vy: landVy });
      return { samples, flightTime: landT, maxHeight, range: landX };
    }

    t = nextT;
    x = nextX;
    y = nextY;
    vx = nextVx;
    vy = nextVy;
    samples.push({ t, x, y, vx, vy });
  }

  return { samples, flightTime: t, maxHeight, range: x };
}

function sampleDragAtTime(samples: DragSample[], t: number): DragSample {
  if (samples.length === 0) return { t: 0, x: 0, y: 0, vx: 0, vy: 0 };
  const last = samples[samples.length - 1];
  if (t >= last.t) return last;
  if (t <= 0) return samples[0];

  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = b.t - a.t || 1;
  const f = (t - a.t) / span;
  return {
    t,
    x: a.x + f * (b.x - a.x),
    y: a.y + f * (b.y - a.y),
    vx: a.vx + f * (b.vx - a.vx),
    vy: a.vy + f * (b.vy - a.vy),
  };
}

export const ProjectileLab: React.FC<LabProps> = ({ onAsk }) => {
  const [speed, setSpeed] = useState<number>(22); // u in m/s
  const [angleDeg, setAngleDeg] = useState<number>(45); // theta in deg
  const [h0, setH0] = useState<number>(0); // initial height in m
  const [gravity, setGravity] = useState<number>(9.81); // g in m/s^2
  const [airResistance, setAirResistance] = useState<boolean>(false);

  const [simTime, setSimTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const thetaRad = (angleDeg * Math.PI) / 180;
  const ux = speed * Math.cos(thetaRad);
  const uy = speed * Math.sin(thetaRad);

  // Ideal projectile analytical metrics
  const ideal = useMemo(() => {
    const disc = uy * uy + 2 * gravity * h0;
    const flightTime = (uy + Math.sqrt(Math.max(0, disc))) / gravity;
    const apexTime = uy > 0 ? uy / gravity : 0;
    const maxHeight = uy > 0 ? h0 + (uy * uy) / (2 * gravity) : h0;
    const apexX = ux * apexTime;
    const range = ux * flightTime;

    const points: { t: number; x: number; y: number; vx: number; vy: number }[] = [];
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const t = (flightTime * i) / steps;
      const x = ux * t;
      const y = Math.max(0, h0 + uy * t - 0.5 * gravity * t * t);
      points.push({ t, x, y, vx: ux, vy: uy - gravity * t });
    }
    return { flightTime, apexTime, maxHeight, apexX, range, points };
  }, [ux, uy, h0, gravity]);

  // Drag trajectory (always computed smoothly so toggling is instant)
  const drag = useMemo(() => {
    return computeDragTrajectory(speed, thetaRad, h0, gravity);
  }, [speed, thetaRad, h0, gravity]);

  const activeFlightTime = airResistance ? Math.max(ideal.flightTime, drag.flightTime) : ideal.flightTime;
  const clampedTime = Math.min(simTime, activeFlightTime);

  // Animation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const step = (ts: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
      }
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;

      setSimTime((prev) => {
        const next = prev + dt;
        if (next >= activeFlightTime) {
          setIsPlaying(false);
          return activeFlightTime;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, activeFlightTime]);

  // Reset time cleanly if parameters shrink flight time below current simTime
  useEffect(() => {
    setSimTime((prev) => (prev > activeFlightTime ? activeFlightTime : prev));
  }, [activeFlightTime]);

  // Live instantaneous state at clampedTime
  const idealNowT = Math.min(clampedTime, ideal.flightTime);
  const idealNow = {
    x: ux * idealNowT,
    y: Math.max(0, h0 + uy * idealNowT - 0.5 * gravity * idealNowT * idealNowT),
    vx: ux,
    vy: uy - gravity * idealNowT,
  };
  const dragNow = sampleDragAtTime(drag.samples, clampedTime);

  const live = airResistance ? dragNow : idealNow;
  const liveSpeed = Math.hypot(live.vx, live.vy);
  const liveAngleDeg = (Math.atan2(live.vy, live.vx) * 180) / Math.PI;

  const displayedFlightTime = airResistance ? drag.flightTime : ideal.flightTime;
  const displayedMaxHeight = airResistance ? drag.maxHeight : ideal.maxHeight;
  const displayedRange = airResistance ? drag.range : ideal.range;

  const buildLiveContext = () =>
    `[Live Projectile Lab] u = ${speed.toFixed(1)} m/s, θ = ${angleDeg}°, h₀ = ${h0.toFixed(1)} m, g = ${gravity.toFixed(2)} m/s², Air Resistance = ${
      airResistance ? 'ON (quadratic drag)' : 'OFF (ideal)'
    } | At t = ${clampedTime.toFixed(2)} s: x = ${live.x.toFixed(2)} m, y = ${live.y.toFixed(2)} m, vx = ${live.vx.toFixed(2)} m/s, vy = ${live.vy.toFixed(
      2
    )} m/s, |v| = ${liveSpeed.toFixed(2)} m/s | Ideal: T = ${ideal.flightTime.toFixed(2)} s, Hmax = ${ideal.maxHeight.toFixed(
      2
    )} m, R = ${ideal.range.toFixed(2)} m${
      airResistance
        ? ` | With Drag: T = ${drag.flightTime.toFixed(2)} s, Hmax = ${drag.maxHeight.toFixed(2)} m, R = ${drag.range.toFixed(2)} m`
        : ''
    }`;

  const ask = (
    id: string,
    title: string,
    snippet: string,
    conceptKey: string = 'projectile-motion'
  ) => {
    const payload: AskContext = {
      id: `proj-${id}`,
      topicId: 'kinematics-dynamics',
      title,
      snippet,
      sourceType: 'simulation',
      extraContext: buildLiveContext(),
      conceptKey,
    };
    onAsk(payload);
  };

  // Main SVG Canvas coordinate mapping
  const svgW = 680;
  const svgH = 340;
  const padL = 56;
  const padR = 36;
  const padT = 36;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const worldMaxX = Math.max(20, ideal.range * 1.12);
  const worldMaxY = Math.max(12, ideal.maxHeight * 1.24);

  const toSvgX = (x: number) => padL + (x / worldMaxX) * plotW;
  const toSvgY = (y: number) => svgH - padB - (y / worldMaxY) * plotH;

  const idealPathD = ideal.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.y).toFixed(1)}`)
    .join(' ');

  const dragPathD = drag.samples
    .filter((_, idx) => idx % 2 === 0 || idx === drag.samples.length - 1)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.y).toFixed(1)}`)
    .join(' ');

  // Vector arrow scaling in pixels (keep readable regardless of launch speed)
  const vecScale = 58 / Math.max(speed, 10);
  const bx = toSvgX(live.x);
  const by = toSvgY(live.y);
  const vxEndX = bx + live.vx * vecScale;
  const vyEndY = by - live.vy * vecScale;
  const vEndX = bx + live.vx * vecScale;
  const vEndY = by - live.vy * vecScale;

  // Mini Graphs coordinate helpers
  const gW = 310;
  const gH = 158;
  const gPadL = 44;
  const gPadR = 18;
  const gPadT = 22;
  const gPadB = 28;
  const gPlotW = gW - gPadL - gPadR;
  const gPlotH = gH - gPadT - gPadB;

  const tAxisMax = Math.max(1, ideal.flightTime);
  const vxMax = Math.max(10, speed * 1.15);
  const vyAbsMax = Math.max(10, Math.abs(uy), Math.abs(uy - gravity * ideal.flightTime)) * 1.15;

  const gToX = (t: number) => gPadL + (t / tAxisMax) * gPlotW;
  const gVxToY = (vx: number) => gH - gPadB - (Math.max(0, vx) / vxMax) * gPlotH;
  const gVyToY = (vy: number) => gPadT + ((vyAbsMax - vy) / (2 * vyAbsMax)) * gPlotH;

  const dragVxPath = drag.samples
    .filter((_, idx) => idx % 3 === 0 || idx === drag.samples.length - 1)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${gToX(p.t).toFixed(1)} ${gVxToY(p.vx).toFixed(1)}`)
    .join(' ');

  const dragVyPath = drag.samples
    .filter((_, idx) => idx % 3 === 0 || idx === drag.samples.length - 1)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${gToX(p.t).toFixed(1)} ${gVyToY(p.vy).toFixed(1)}`)
    .join(' ');

  const handleTogglePlay = () => {
    if (simTime >= activeFlightTime - 0.01) {
      setSimTime(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setSimTime(0);
  };

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => worldMaxX * f);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => worldMaxY * f);

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5DEC9] bg-white px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#D9531E]" strokeWidth={1.6} />
            <h2 className="font-editorial text-xl font-semibold tracking-tight text-[#1C1917]">
              拋體運動實驗室 Projectile Motion Lab
            </h2>
            <span className="rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C857B]">
              WPH11 · Kinematics
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6359]">
            點擊畫布上任何向量箭頭、最高點、圖表或數值卡，即時向 AI 導師發問當前數據。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#1C1917] px-4 py-2 text-xs font-medium tracking-wide text-[#FAF8F4] transition hover:bg-[#D9531E]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? '暫停 Pause' : simTime >= activeFlightTime - 0.01 ? '重播 Replay' : '發射 Play'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D6CEBC] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] transition hover:border-[#1C1917]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置 Reset
          </button>
        </div>
      </div>

      {/* Main Layout: Canvas + Controls */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: SVG Canvas & Mini Graphs */}
        <div className="space-y-4 xl:col-span-8">
          {/* Trajectory Canvas */}
          <div className="overflow-hidden rounded-sm border border-[#E5DEC9] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
                實時軌跡與速度分解 · Trajectory &amp; Velocity Vectors
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    ask(
                      'legend-vx',
                      '水平速度分量 vx (Horizontal Velocity)',
                      `vx = u cosθ = ${ux.toFixed(2)} m/s。在無空氣阻力下，水平方向無淨力，vx 保持不變！`,
                      'projectile-motion'
                    )
                  }
                  className="group inline-flex items-center gap-1.5 rounded-sm border border-transparent px-2 py-0.5 font-medium text-[#1E3A5F] transition hover:border-[#E5DEC9] hover:bg-[#FAF8F4]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#1E3A5F]" />
                  vₓ (水平)
                  <span className="text-[10px] text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                </button>
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    ask(
                      'legend-vy',
                      '垂直速度分量 vy (Vertical Velocity)',
                      `vy = u sinθ − gt，受重力加速度 g = ${gravity.toFixed(2)} m/s² 影響而均勻改變。`,
                      'projectile-motion'
                    )
                  }
                  className="group inline-flex items-center gap-1.5 rounded-sm border border-transparent px-2 py-0.5 font-medium text-[#9A7228] transition hover:border-[#E5DEC9] hover:bg-[#FAF8F4]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#9A7228]" />
                  vᵧ (垂直)
                  <span className="text-[10px] text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                </button>
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    ask(
                      'legend-v',
                      '合速度 |v| (Resultant Velocity)',
                      `|v| = √(vx² + vy²) = ${liveSpeed.toFixed(2)} m/s，方向永遠沿著軌跡切線！`,
                      'projectile-motion'
                    )
                  }
                  className="group inline-flex items-center gap-1.5 rounded-sm border border-transparent px-2 py-0.5 font-medium text-[#D9531E] transition hover:border-[#E5DEC9] hover:bg-[#FAF8F4]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#D9531E]" />
                  合速度 v
                  <span className="text-[10px] text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                </button>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]"
            >
              <defs>
                <marker id="arrow-navy" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L7,3 z" fill="#1E3A5F" />
                </marker>
                <marker id="arrow-brass" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L7,3 z" fill="#9A7228" />
                </marker>
                <marker id="arrow-hermes" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L7,3 z" fill="#D9531E" />
                </marker>
                <pattern id="ground-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="10" stroke="#D6CEBC" strokeWidth="1.2" />
                </pattern>
              </defs>

              {/* Grid lines */}
              {xTicks.map((xv, i) => {
                const sx = toSvgX(xv);
                return (
                  <g key={`gx-${i}`}>
                    <line x1={sx} y1={padT} x2={sx} y2={svgH - padB} stroke="#EDE7DA" strokeDasharray="3 3" />
                    <text x={sx} y={svgH - padB + 16} textAnchor="middle" fill="#8C857B" fontSize="10" fontFamily="monospace">
                      {xv.toFixed(0)}m
                    </text>
                  </g>
                );
              })}
              {yTicks.map((yv, i) => {
                const sy = toSvgY(yv);
                return (
                  <g key={`gy-${i}`}>
                    <line x1={padL} y1={sy} x2={svgW - padR} y2={sy} stroke="#EDE7DA" strokeDasharray="3 3" />
                    <text x={padL - 8} y={sy + 3} textAnchor="end" fill="#8C857B" fontSize="10" fontFamily="monospace">
                      {yv.toFixed(0)}m
                    </text>
                  </g>
                );
              })}

              {/* Ground */}
              <rect x={padL - 10} y={toSvgY(0)} width={plotW + 20} height={14} fill="url(#ground-hatch)" opacity="0.9" />
              <line x1={padL - 10} y1={toSvgY(0)} x2={svgW - padR + 10} y2={toSvgY(0)} stroke="#1C1917" strokeWidth="1.6" />

              {/* Launch Platform when h0 > 0 */}
              {h0 > 0 && (
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'platform-h0',
                      '發射高度 h₀ (Initial Launch Height)',
                      `從高台 h₀ = ${h0.toFixed(1)} m 發射，垂直位移 s_y = -${h0.toFixed(1)} m（以向上為正），會增加滯空時間與射程。`,
                      'suvat'
                    )
                  }
                >
                  <rect
                    x={padL - 22}
                    y={toSvgY(h0)}
                    width={22}
                    height={toSvgY(0) - toSvgY(h0)}
                    fill="#F3EFE7"
                    stroke="#A89C84"
                    strokeWidth="1.4"
                    rx="1"
                  />
                  <text
                    x={padL - 26}
                    y={(toSvgY(h0) + toSvgY(0)) / 2 + 4}
                    textAnchor="end"
                    fill="#6B6359"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    h₀={h0}m
                  </text>
                </g>
              )}

              {/* Ideal trajectory dashed curve */}
              <path
                d={idealPathD}
                fill="none"
                stroke="#1E3A5F"
                strokeWidth={airResistance ? 1.6 : 2.2}
                strokeDasharray="6 4"
                opacity={airResistance ? 0.55 : 0.9}
                data-askable="true"
                className="cursor-pointer"
                onClick={() =>
                  ask(
                    'ideal-parabola',
                    '理想拋物線軌跡 Ideal Parabolic Trajectory',
                    `無空氣阻力時，水平勻速 x = (u cosθ)t、垂直勻加速 y = h₀ + (u sinθ)t − ½gt²，合成完美拋物線。`,
                    'projectile-motion'
                  )
                }
              />

              {/* Air resistance trajectory curve */}
              {airResistance && (
                <path
                  d={dragPathD}
                  fill="none"
                  stroke="#9B2C2C"
                  strokeWidth="2.4"
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'drag-curve',
                      '空氣阻力軌跡 Trajectory with Air Resistance',
                      `開啟空氣阻力後，阻力永遠與速度方向相反，令射程由 ${ideal.range.toFixed(1)} m 減至 ${drag.range.toFixed(
                        1
                      )} m，最高點降低，且下降段比上升段更陡峭（不對稱）！`,
                      'projectile-motion'
                    )
                  }
                />
              )}

              {/* Apex marker on ideal curve */}
              {angleDeg > 0 && (
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'apex-point',
                      '最高點 Apex (vᵧ = 0)',
                      `在最高點 t = ${ideal.apexTime.toFixed(2)} s，垂直速度 vᵧ = 0，但水平速度 vₓ = ${ux.toFixed(
                        2
                      )} m/s ≠ 0，且加速度依然向下 = ${gravity.toFixed(2)} m/s²！`,
                      'projectile-motion'
                    )
                  }
                >
                  <line
                    x1={toSvgX(ideal.apexX)}
                    y1={toSvgY(ideal.maxHeight)}
                    x2={toSvgX(ideal.apexX)}
                    y2={toSvgY(0)}
                    stroke="#9A7228"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    opacity="0.55"
                  />
                  <circle cx={toSvgX(ideal.apexX)} cy={toSvgY(ideal.maxHeight)} r="4.5" fill="#9A7228" stroke="#FCFBF8" strokeWidth="1.5" />
                  <rect
                    x={Math.min(svgW - 152, Math.max(padL + 4, toSvgX(ideal.apexX) - 58))}
                    y={Math.max(6, toSvgY(ideal.maxHeight) - 27)}
                    width="116"
                    height="19"
                    rx="2"
                    fill="#FAF8F4"
                    stroke="#9A7228"
                    strokeWidth="1"
                  />
                  <text
                    x={Math.min(svgW - 94, Math.max(padL + 62, toSvgX(ideal.apexX)))}
                    y={Math.max(19, toSvgY(ideal.maxHeight) - 14)}
                    textAnchor="middle"
                    fill="#9A7228"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    Apex H={ideal.maxHeight.toFixed(1)}m (vᵧ=0)
                  </text>
                </g>
              )}

              {/* Range R marker along ground */}
              <g
                data-askable="true"
                className="cursor-pointer"
                onClick={() =>
                  ask(
                    'range-marker',
                    '水平射程 Horizontal Range R',
                    `理想射程 R = uₓ × T = ${ideal.range.toFixed(2)} m${
                      airResistance ? `；有阻力射程 R_drag = ${drag.range.toFixed(2)} m` : ''
                    }。平地發射 (h₀=0) 時 45° 射程最大。`,
                    'projectile-motion'
                  )
                }
              >
                <line
                  x1={toSvgX(0)}
                  y1={toSvgY(0) + 28}
                  x2={toSvgX(displayedRange)}
                  y2={toSvgY(0) + 28}
                  stroke="#2D5A43"
                  strokeWidth="1.5"
                />
                <line x1={toSvgX(0)} y1={toSvgY(0) + 22} x2={toSvgX(0)} y2={toSvgY(0) + 34} stroke="#2D5A43" strokeWidth="1.4" />
                <line
                  x1={toSvgX(displayedRange)}
                  y1={toSvgY(0) + 22}
                  x2={toSvgX(displayedRange)}
                  y2={toSvgY(0) + 34}
                  stroke="#2D5A43"
                  strokeWidth="1.4"
                />
                <rect
                  x={(toSvgX(0) + toSvgX(displayedRange)) / 2 - 44}
                  y={toSvgY(0) + 19}
                  width="88"
                  height="17"
                  rx="2"
                  fill="#FCFBF8"
                  stroke="#2D5A43"
                  strokeWidth="1"
                />
                <text
                  x={(toSvgX(0) + toSvgX(displayedRange)) / 2}
                  y={toSvgY(0) + 31}
                  textAnchor="middle"
                  fill="#2D5A43"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="monospace"
                >
                  R = {displayedRange.toFixed(1)} m
                </text>
              </g>

              {/* Ghost ideal projectile when air resistance is ON */}
              {airResistance && (
                <circle
                  cx={toSvgX(idealNow.x)}
                  cy={toSvgY(idealNow.y)}
                  r="5.5"
                  fill="#1E3A5F"
                  opacity="0.3"
                  stroke="#1E3A5F"
                  strokeWidth="1"
                />
              )}

              {/* Live Velocity Vectors on Projectile */}
              {/* Resultant dashed rectangle */}
              <line x1={vxEndX} y1={by} x2={vEndX} y2={vEndY} stroke="#CFC5AE" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={bx} y1={vyEndY} x2={vEndX} y2={vEndY} stroke="#CFC5AE" strokeWidth="1" strokeDasharray="2 2" />

              {/* vx arrow (Prussian Navy) */}
              {Math.abs(live.vx) > 0.2 && (
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'vec-vx',
                      '水平速度向量 vx',
                      `當前 vₓ = ${live.vx.toFixed(2)} m/s。水平運動與垂直運動互相獨立 (Independence of perpendicular motions)。`,
                      'projectile-motion'
                    )
                  }
                >
                  <line
                    x1={bx}
                    y1={by}
                    x2={vxEndX}
                    y2={by}
                    stroke="#1E3A5F"
                    strokeWidth="2.2"
                    markerEnd="url(#arrow-navy)"
                  />
                  <text
                    x={(bx + vxEndX) / 2}
                    y={by + (live.vy >= 0 ? 14 : -8)}
                    textAnchor="middle"
                    fill="#1E3A5F"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    vₓ={live.vx.toFixed(1)}
                  </text>
                </g>
              )}

              {/* vy arrow (Warm Brass) */}
              {Math.abs(live.vy) > 0.3 && (
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'vec-vy',
                      '垂直速度向量 vy',
                      `當前 vᵧ = ${live.vy.toFixed(2)} m/s (${live.vy > 0 ? '上升中' : '下降中'})。每過 1 秒，vᵧ 減少 ${gravity.toFixed(
                        2
                      )} m/s。`,
                      'projectile-motion'
                    )
                  }
                >
                  <line
                    x1={bx}
                    y1={by}
                    x2={bx}
                    y2={vyEndY}
                    stroke="#9A7228"
                    strokeWidth="2.2"
                    markerEnd="url(#arrow-brass)"
                  />
                  <text
                    x={bx - 8}
                    y={(by + vyEndY) / 2 + 3}
                    textAnchor="end"
                    fill="#9A7228"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    vᵧ={live.vy.toFixed(1)}
                  </text>
                </g>
              )}

              {/* resultant v arrow (Hermes Orange) */}
              {liveSpeed > 0.4 && (
                <g
                  data-askable="true"
                  className="cursor-pointer"
                  onClick={() =>
                    ask(
                      'vec-v',
                      '合速度向量 Resultant Velocity v',
                      `當前 |v| = ${liveSpeed.toFixed(2)} m/s，與水平夾角 ${liveAngleDeg.toFixed(1)}°。用畢氏定理 √(vₓ² + vᵧ²) 計算。`,
                      'projectile-motion'
                    )
                  }
                >
                  <line
                    x1={bx}
                    y1={by}
                    x2={vEndX}
                    y2={vEndY}
                    stroke="#D9531E"
                    strokeWidth="2.6"
                    markerEnd="url(#arrow-hermes)"
                  />
                  <text
                    x={vEndX + 8}
                    y={vEndY + 3}
                    fill="#D9531E"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    v={liveSpeed.toFixed(1)}
                  </text>
                </g>
              )}

              {/* Active Projectile Ball */}
              <circle
                cx={bx}
                cy={by}
                r="6.5"
                fill={airResistance ? '#9B2C2C' : '#1C1917'}
                stroke="#FCFBF8"
                strokeWidth="2"
              />
            </svg>

            {/* Time Scrubber */}
            <div className="mt-3 flex items-center gap-3 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-3.5 py-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6359]">時間軸 Time t</span>
              <input
                type="range"
                min={0}
                max={activeFlightTime || 1}
                step={0.01}
                value={clampedTime}
                onChange={(e) => {
                  setIsPlaying(false);
                  setSimTime(parseFloat(e.target.value));
                }}
                className="flex-1 cursor-pointer"
              />
              <span className="w-24 text-right font-mono text-xs font-semibold text-[#1C1917]">
                {clampedTime.toFixed(2)} / {activeFlightTime.toFixed(2)} s
              </span>
            </div>
          </div>

          {/* Synchronized Side-by-Side Mini Graphs: vx-t & vy-t */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* vx vs t */}
            <div
              data-askable="true"
              onClick={() =>
                ask(
                  'graph-vx-t',
                  'vₓ–t 圖表 (Horizontal Velocity vs Time)',
                  `理想情況下 vₓ = ${ux.toFixed(2)} m/s 是一條水平直線（斜率 = 0，代表水平加速度 aₓ = 0）；圖線下面積 = 水平射程 R = ${ideal.range.toFixed(
                    2
                  )} m。`,
                  'vt-graph'
                )
              }
              className="group cursor-pointer rounded-sm border border-[#E5DEC9] bg-white p-3.5 transition hover:border-[#D9531E]"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1E3A5F]">
                  vₓ vs t（水平速度圖）
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] transition group-hover:text-[#D9531E]">
                  Ask ↗
                </span>
              </div>
              <svg viewBox={`0 0 ${gW} ${gH}`} className="h-auto w-full select-none rounded-sm border border-[#EDE7DA] bg-[#FCFBF8]">
                {/* Axes */}
                <line x1={gPadL} y1={gPadT} x2={gPadL} y2={gH - gPadB} stroke="#1C1917" strokeWidth="1.2" />
                <line x1={gPadL} y1={gH - gPadB} x2={gW - gPadR} y2={gH - gPadB} stroke="#1C1917" strokeWidth="1.2" />
                {/* Shaded Area = Range */}
                <rect
                  x={gPadL}
                  y={gVxToY(ux)}
                  width={Math.max(0, gToX(idealNowT) - gPadL)}
                  height={Math.max(0, gH - gPadB - gVxToY(ux))}
                  fill="#1E3A5F"
                  opacity="0.1"
                />
                {/* Ideal flat line */}
                <line
                  x1={gPadL}
                  y1={gVxToY(ux)}
                  x2={gToX(ideal.flightTime)}
                  y2={gVxToY(ux)}
                  stroke="#1E3A5F"
                  strokeWidth="2.2"
                  strokeDasharray={airResistance ? '4 3' : undefined}
                />
                {/* Drag decaying curve */}
                {airResistance && <path d={dragVxPath} fill="none" stroke="#9B2C2C" strokeWidth="2.2" />}
                {/* Time cursor */}
                <line
                  x1={gToX(Math.min(clampedTime, tAxisMax))}
                  y1={gPadT}
                  x2={gToX(Math.min(clampedTime, tAxisMax))}
                  y2={gH - gPadB}
                  stroke="#A89C84"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={gToX(Math.min(clampedTime, tAxisMax))}
                  cy={gVxToY(live.vx)}
                  r="4"
                  fill={airResistance ? '#9B2C2C' : '#1E3A5F'}
                  stroke="#FCFBF8"
                  strokeWidth="1.5"
                />
                <text x={gPadL - 6} y={gVxToY(ux) + 3} textAnchor="end" fill="#1E3A5F" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                  {ux.toFixed(1)}
                </text>
                <text x={gPadL - 6} y={gH - gPadB + 3} textAnchor="end" fill="#8C857B" fontSize="9" fontFamily="monospace">
                  0
                </text>
                <text x={gW - gPadR} y={gH - 8} textAnchor="end" fill="#6B6359" fontSize="9.5">
                  t (s)
                </text>
                <text x={gPadL + 6} y={gPadT + 10} fill="#6B6359" fontSize="9">
                  常數直線 (aₓ = 0) · 面積 = R
                </text>
              </svg>
            </div>

            {/* vy vs t */}
            <div
              data-askable="true"
              onClick={() =>
                ask(
                  'graph-vy-t',
                  'vᵧ–t 圖表 (Vertical Velocity vs Time)',
                  `理想 vᵧ–t 圖是一條斜率恆為 −g = −${gravity.toFixed(
                    2
                  )} m/s² 的直線！穿過橫軸 (vᵧ = 0) 的時刻 t = ${ideal.apexTime.toFixed(
                    2
                  )} s 就是最高點 Apex；正負面積分別代表上升與下降高度。`,
                  'vt-graph'
                )
              }
              className="group cursor-pointer rounded-sm border border-[#E5DEC9] bg-white p-3.5 transition hover:border-[#D9531E]"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#9A7228]">
                  vᵧ vs t（垂直速度圖）
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] transition group-hover:text-[#D9531E]">
                  Ask ↗
                </span>
              </div>
              <svg viewBox={`0 0 ${gW} ${gH}`} className="h-auto w-full select-none rounded-sm border border-[#EDE7DA] bg-[#FCFBF8]">
                {/* Axes */}
                <line x1={gPadL} y1={gPadT} x2={gPadL} y2={gH - gPadB} stroke="#1C1917" strokeWidth="1.2" />
                <line x1={gPadL} y1={gVyToY(0)} x2={gW - gPadR} y2={gVyToY(0)} stroke="#A89C84" strokeWidth="1.2" />
                {/* Ideal straight line gradient -g */}
                <line
                  x1={gPadL}
                  y1={gVyToY(uy)}
                  x2={gToX(ideal.flightTime)}
                  y2={gVyToY(uy - gravity * ideal.flightTime)}
                  stroke="#9A7228"
                  strokeWidth="2.2"
                  strokeDasharray={airResistance ? '4 3' : undefined}
                />
                {/* Drag curve */}
                {airResistance && <path d={dragVyPath} fill="none" stroke="#9B2C2C" strokeWidth="2.2" />}
                {/* Apex crossing dot */}
                {ideal.apexTime > 0 && (
                  <circle cx={gToX(ideal.apexTime)} cy={gVyToY(0)} r="3.5" fill="#9A7228" />
                )}
                {/* Time cursor */}
                <line
                  x1={gToX(Math.min(clampedTime, tAxisMax))}
                  y1={gPadT}
                  x2={gToX(Math.min(clampedTime, tAxisMax))}
                  y2={gH - gPadB}
                  stroke="#A89C84"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={gToX(Math.min(clampedTime, tAxisMax))}
                  cy={gVyToY(live.vy)}
                  r="4"
                  fill={airResistance ? '#9B2C2C' : '#9A7228'}
                  stroke="#FCFBF8"
                  strokeWidth="1.5"
                />
                <text x={gPadL - 6} y={gVyToY(uy) + 3} textAnchor="end" fill="#9A7228" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                  +{uy.toFixed(0)}
                </text>
                <text x={gPadL - 6} y={gVyToY(0) + 3} textAnchor="end" fill="#8C857B" fontSize="9" fontFamily="monospace">
                  0
                </text>
                <text x={gW - gPadR} y={gH - 8} textAnchor="end" fill="#6B6359" fontSize="9.5">
                  t (s)
                </text>
                <text x={gPadL + 6} y={gPadT + 10} fill="#9A7228" fontSize="9" fontWeight="600">
                  斜率 Gradient = −g = −{gravity.toFixed(2)} m/s²
                </text>
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Controls & Live Clickable Metric Cards */}
        <div className="space-y-4 xl:col-span-4">
          {/* Controls Panel */}
          <div className="space-y-3.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
              <Sliders className="h-3.5 w-3.5 text-[#D9531E]" />
              參數設定 Parameters
            </div>

            {/* Launch Speed u */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">初速度 Launch Speed (u)</span>
                <span className="font-mono font-semibold text-[#1C1917]">{speed.toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min={5}
                max={40}
                step={0.5}
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Launch Angle theta */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">發射仰角 Launch Angle (θ)</span>
                <span className="font-mono font-semibold text-[#9A7228]">{angleDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={1}
                value={angleDeg}
                onChange={(e) => setAngleDeg(parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Initial Height h0 */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">發射高度 Initial Height (h₀)</span>
                <span className="font-mono font-semibold text-[#2D5A43]">{h0.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={h0}
                onChange={(e) => setH0(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Gravity g + presets */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">重力加速度 Gravity (g)</span>
                <span className="font-mono font-semibold text-[#1E3A5F]">{gravity.toFixed(2)} m/s²</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={20.0}
                step={0.01}
                value={gravity}
                onChange={(e) => setGravity(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {GRAVITY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setGravity(p.value)}
                    className={`rounded-sm border px-2 py-1.5 text-[11px] font-medium transition ${
                      Math.abs(gravity - p.value) < 0.05
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                        : 'border-[#D6CEBC] bg-white text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Air Resistance Toggle */}
            <div className="flex items-center justify-between rounded-sm border border-[#E5DEC9] bg-white px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <Wind className={`h-4 w-4 ${airResistance ? 'text-[#9B2C2C]' : 'text-[#8C857B]'}`} strokeWidth={1.6} />
                <div>
                  <div className="text-xs font-semibold text-[#1C1917]">空氣阻力 Air Resistance</div>
                  <div className="text-[10px] text-[#6B6359]">對比理想拋物線 vs 阻力衰減曲線</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAirResistance((v) => !v)}
                className={`relative h-5 w-10 rounded-full transition ${
                  airResistance ? 'bg-[#9B2C2C]' : 'bg-[#DFD8C8]'
                }`}
              >
                <span
                  className={`block h-3.5 w-3.5 translate-x-1 rounded-full bg-[#FAF8F4] transition ${
                    airResistance ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Live Clickable Metric Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'metric-flight-time',
                  '滯空時間 Time of Flight (T)',
                  `T = ${displayedFlightTime.toFixed(2)} s。只由垂直運動決定：s_y = u_y t − ½gt²！水平速度完全不影響滯空時間。`,
                  'suvat'
                )
              }
              className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                <span>滯空時間 T</span>
                <span className="transition group-hover:text-[#D9531E]">↗</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-[#1E3A5F]">
                {displayedFlightTime.toFixed(2)} <span className="text-xs font-normal text-[#8C857B]">s</span>
              </div>
              {airResistance && (
                <div className="mt-0.5 text-[10px] text-[#8C857B]">理想: {ideal.flightTime.toFixed(2)} s</div>
              )}
            </button>

            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'metric-max-height',
                  '最大高度 Max Height (H_max)',
                  `H_max = ${displayedMaxHeight.toFixed(2)} m。理想公式 H_max = h₀ + (u sinθ)² / (2g)，由 v_y² = u_y² − 2gΔh 推導。`,
                  'suvat'
                )
              }
              className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                <span>最大高度 Hₘₐₓ</span>
                <span className="transition group-hover:text-[#D9531E]">↗</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-[#9A7228]">
                {displayedMaxHeight.toFixed(2)} <span className="text-xs font-normal text-[#8C857B]">m</span>
              </div>
              {airResistance && (
                <div className="mt-0.5 text-[10px] text-[#8C857B]">理想: {ideal.maxHeight.toFixed(2)} m</div>
              )}
            </button>

            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'metric-range',
                  '水平射程 Horizontal Range (R)',
                  `R = ${displayedRange.toFixed(2)} m。無阻力時 R = (u cosθ) × T。`,
                  'projectile-motion'
                )
              }
              className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                <span>水平射程 R</span>
                <span className="transition group-hover:text-[#D9531E]">↗</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-[#2D5A43]">
                {displayedRange.toFixed(2)} <span className="text-xs font-normal text-[#8C857B]">m</span>
              </div>
              {airResistance && (
                <div className="mt-0.5 text-[10px] text-[#8C857B]">理想: {ideal.range.toFixed(2)} m</div>
              )}
            </button>

            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'metric-live-speed',
                  '瞬時合速度 |v| (Instantaneous Speed)',
                  `在 t = ${clampedTime.toFixed(2)} s，|v| = √(${live.vx.toFixed(2)}² + ${live.vy.toFixed(
                    2
                  )}²) = ${liveSpeed.toFixed(2)} m/s，仰角 ${liveAngleDeg.toFixed(1)}°。`,
                  'projectile-motion'
                )
              }
              className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#8C857B]">
                <span>瞬時速率 |v|</span>
                <span className="transition group-hover:text-[#D9531E]">↗</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-[#D9531E]">
                {liveSpeed.toFixed(2)} <span className="text-xs font-normal text-[#8C857B]">m/s</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#6B6359]">
                vₓ={live.vx.toFixed(1)} · vᵧ={live.vy.toFixed(1)}
              </div>
            </button>
          </div>

          {/* Clickable Key Equations */}
          <div className="rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-3.5">
            <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
              WPH11 核心公式（點擊提問）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                {
                  id: 'eq-ux',
                  label: 'vₓ = u cosθ',
                  title: '水平方向勻速公式 vₓ = u cosθ',
                  snippet: `目前 u cosθ = ${speed} × cos(${angleDeg}°) = ${ux.toFixed(2)} m/s`,
                  key: 'projectile-motion',
                },
                {
                  id: 'eq-vy',
                  label: 'vᵧ = u sinθ − gt',
                  title: '垂直速度公式 vᵧ = u sinθ − gt',
                  snippet: `目前初值 u sinθ = ${uy.toFixed(2)} m/s，在 t = ${clampedTime.toFixed(2)} s 時 vᵧ = ${idealNow.vy.toFixed(2)} m/s`,
                  key: 'suvat',
                },
                {
                  id: 'eq-sy',
                  label: 'sᵧ = uᵧt − ½gt²',
                  title: '垂直位移 SUVAT 公式',
                  snippet: '用於求滯空時間 T（設 sᵧ = −h₀）或任意時刻高度。',
                  key: 'suvat',
                },
              ].map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  data-askable="true"
                  onClick={() => ask(eq.id, eq.title, eq.snippet, eq.key)}
                  className="group inline-flex items-center gap-1.5 rounded-sm border border-[#D6CEBC] bg-white px-2.5 py-1 font-mono text-xs text-[#1C1917] transition hover:border-[#D9531E] hover:bg-[#FBF4EE]"
                >
                  {eq.label}
                  <span className="text-[10px] text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectileLab;
