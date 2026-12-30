import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Scale,
  Flame,
  ArrowLeftRight,
  AlertTriangle,
} from 'lucide-react';
import { AskContext, LabProps } from '../../types/physics';

const TRACK_LENGTH_M = 14;
const TRACK_LEFT_PX = 36;
const TRACK_WIDTH_PX = 628;
const INIT_X1 = 2.4;
const INIT_X2 = 9.8;

function trolleyWidthPx(massKg: number): number {
  return 54 + Math.min(24, massKg * 2.2);
}

function trolleyHalfWidthM(massKg: number): number {
  return (trolleyWidthPx(massKg) / 2) * (TRACK_LENGTH_M / TRACK_WIDTH_PX);
}

export const CollisionMomentumLab: React.FC<LabProps> = ({ onAsk }) => {
  const [m1, setM1] = useState<number>(4.0);
  const [u1, setU1] = useState<number>(6.0);
  const [m2, setM2] = useState<number>(2.0);
  const [u2, setU2] = useState<number>(-2.0);
  const [restitution, setRestitution] = useState<number>(1.0);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [simTime, setSimTime] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Core 1D collision physics
  const physics = useMemo(() => {
    const halfW1 = trolleyHalfWidthM(m1);
    const halfW2 = trolleyHalfWidthM(m2);
    const relApproach = u1 - u2;
    const willCollide = relApproach > 0.01;
    const initialGap = Math.max(0.1, INIT_X2 - INIT_X1 - (halfW1 + halfW2));
    const tCollide = willCollide ? initialGap / relApproach : Infinity;

    // Post-collision velocities via Conservation of Momentum + Newton's Law of Restitution
    const pBefore = m1 * u1 + m2 * u2;
    const v1 = willCollide
      ? (m1 * u1 + m2 * u2 - m2 * restitution * (u1 - u2)) / (m1 + m2)
      : u1;
    const v2 = willCollide
      ? (m1 * u1 + m2 * u2 + m1 * restitution * (u1 - u2)) / (m1 + m2)
      : u2;

    const pAfter = m1 * v1 + m2 * v2;

    const ke1Before = 0.5 * m1 * u1 * u1;
    const ke2Before = 0.5 * m2 * u2 * u2;
    const keBefore = ke1Before + ke2Before;

    const ke1After = 0.5 * m1 * v1 * v1;
    const ke2After = 0.5 * m2 * v2 * v2;
    const keAfter = ke1After + ke2After;

    const keLost = Math.max(0, keBefore - keAfter);
    const keLostPct = keBefore > 1e-6 ? (keLost / keBefore) * 100 : 0;

    // Impulse on Trolley 2 (+x) and Trolley 1 (-x)
    const impulse2 = m2 * (v2 - u2);
    const impulse1 = m1 * (v1 - u1); // = -impulse2
    const impulseMag = Math.abs(impulse2);

    // Realistic contact duration Δt (slightly longer for softer/inelastic impact)
    const contactDt = 0.08 + (1 - restitution) * 0.04; // 0.08s (elastic) to 0.12s (inelastic)
    const avgForce = contactDt > 0 ? impulseMag / contactDt : 0;
    // Half-sine pulse F(t) = F_peak * sin(pi * t / dt) => Area = (2/pi) * F_peak * dt = J
    const peakForce = (Math.PI / 2) * avgForce;

    // Total animation duration before auto-stop
    let maxSimTime = 3.2;
    if (willCollide) {
      const postDuration = 1.4;
      maxSimTime = Math.min(4.8, tCollide + postDuration);
    }

    const collisionTypeLabel =
      restitution >= 0.99
        ? '完全彈性碰撞 (Perfectly Elastic, e = 1)'
        : restitution <= 0.01
          ? '完全非彈性碰撞 — 黏在一起 (Perfectly Inelastic, e = 0)'
          : `部分非彈性碰撞 (Partially Inelastic, e = ${restitution.toFixed(2)})`;

    return {
      halfW1,
      halfW2,
      willCollide,
      tCollide,
      maxSimTime,
      pBefore,
      pAfter,
      p1Before: m1 * u1,
      p2Before: m2 * u2,
      p1After: m1 * v1,
      p2After: m2 * v2,
      v1,
      v2,
      keBefore,
      keAfter,
      keLost,
      keLostPct,
      impulse1,
      impulse2,
      impulseMag,
      contactDt,
      avgForce,
      peakForce,
      collisionTypeLabel,
    };
  }, [m1, u1, m2, u2, restitution]);

  // Reset timeline whenever parameters change
  const resetSim = () => {
    setIsPlaying(false);
    setSimTime(0);
    lastFrameRef.current = null;
  };

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dtSec = Math.min(0.05, (now - lastFrameRef.current) / 1000) * 0.7; // slight slow-mo for visual clarity
      lastFrameRef.current = now;

      setSimTime((prev) => {
        const next = prev + dtSec;
        if (next >= physics.maxSimTime) {
          setIsPlaying(false);
          return physics.maxSimTime;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, physics.maxSimTime]);

  // Instantaneous positions & velocities at simTime
  const state = useMemo(() => {
    const collided = physics.willCollide && simTime >= physics.tCollide;
    let x1: number;
    let x2: number;
    let curV1: number;
    let curV2: number;

    if (!collided) {
      x1 = INIT_X1 + u1 * simTime;
      x2 = INIT_X2 + u2 * simTime;
      curV1 = u1;
      curV2 = u2;
    } else {
      const dtPost = simTime - physics.tCollide;
      const x1AtImpact = INIT_X1 + u1 * physics.tCollide;
      const x2AtImpact = INIT_X2 + u2 * physics.tCollide;
      x1 = x1AtImpact + physics.v1 * dtPost;
      x2 = x2AtImpact + physics.v2 * dtPost;
      curV1 = physics.v1;
      curV2 = physics.v2;
    }

    // Clamp visually inside track rails with soft wall margin
    const clampedX1 = Math.max(
      physics.halfW1 + 0.08,
      Math.min(TRACK_LENGTH_M - physics.halfW1 - 0.08, x1)
    );
    const clampedX2 = Math.max(
      physics.halfW2 + 0.08,
      Math.min(TRACK_LENGTH_M - physics.halfW2 - 0.08, x2)
    );

    const flashActive =
      physics.willCollide &&
      simTime >= physics.tCollide - 0.04 &&
      simTime <= physics.tCollide + 0.55;

    return {
      collided,
      x1: clampedX1,
      x2: clampedX2,
      curV1,
      curV2,
      flashActive,
      impactMidX: physics.willCollide ? INIT_X1 + u1 * physics.tCollide + physics.halfW1 : 6,
    };
  }, [simTime, physics, u1, u2]);

  const ask = (
    id: string,
    title: string,
    snippet: string,
    conceptKey: string,
    extraContext: string
  ) => {
    const ctx: AskContext = {
      id,
      topicId: 'kinematics-dynamics',
      title,
      snippet,
      sourceType: 'simulation',
      conceptKey,
      extraContext,
    };
    onAsk(ctx);
  };

  // SVG coordinate helper for 1D track
  const toSvgX = (xm: number) => TRACK_LEFT_PX + (xm / TRACK_LENGTH_M) * TRACK_WIDTH_PX;

  // Build Force-Time half-sine SVG path
  const ftGraph = useMemo(() => {
    const W = 320;
    const H = 156;
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const midY = padT + plotH / 2;

    const startX = padL + plotW * 0.14;
    const endX = padL + plotW * 0.86;
    const ampY = physics.impulseMag > 0.01 ? plotH * 0.42 : 0;

    const ptsPos: string[] = [];
    const ptsNeg: string[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = startX + frac * (endX - startX);
      const s = Math.sin(Math.PI * frac);
      ptsPos.push(`${x.toFixed(1)},${(midY - ampY * s).toFixed(1)}`);
      ptsNeg.push(`${x.toFixed(1)},${(midY + ampY * s).toFixed(1)}`);
    }

    const posLine = `M ${padL},${midY} L ${startX},${midY} L ${ptsPos.join(' L ')} L ${endX},${midY} L ${W - padR},${midY}`;
    const posArea = `M ${startX},${midY} L ${ptsPos.join(' L ')} L ${endX},${midY} Z`;
    const negLine = `M ${padL},${midY} L ${startX},${midY} L ${ptsNeg.join(' L ')} L ${endX},${midY} L ${W - padR},${midY}`;
    const negArea = `M ${startX},${midY} L ${ptsNeg.join(' L ')} L ${endX},${midY} Z`;

    return { W, H, padL, padR, padT, padB, midY, startX, endX, posLine, posArea, negLine, negArea };
  }, [physics.impulseMag]);

  const maxAbsP = Math.max(10, Math.abs(physics.pBefore), Math.abs(physics.p1Before) + Math.abs(physics.p2Before));
  const maxKE = Math.max(10, physics.keBefore, physics.keAfter);

  const liveSummary = `m₁=${m1.toFixed(1)} kg, u₁=${u1 >= 0 ? '+' : ''}${u1.toFixed(1)} m/s, m₂=${m2.toFixed(1)} kg, u₂=${u2 >= 0 ? '+' : ''}${u2.toFixed(1)} m/s, e=${restitution.toFixed(2)} → v₁=${physics.v1.toFixed(2)} m/s, v₂=${physics.v2.toFixed(2)} m/s`;

  const handlePlayToggle = () => {
    if (!isPlaying && simTime >= physics.maxSimTime - 0.02) {
      setSimTime(0);
    }
    setIsPlaying((p) => !p);
  };

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-sm border border-[#E5DEC9] bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#D9531E]">
              WPH11 • Kinematics &amp; Dynamics
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-[#8C857B]">
              1D Trolley Collision Lab
            </span>
          </div>
          <h2 className="mt-1.5 font-editorial text-xl font-semibold text-[#1C1917]">
            一維滑車碰撞與動量守恆模擬器 (Momentum &amp; Impulse)
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#1C1917] px-4 py-2 text-xs font-medium tracking-wide text-[#FAF8F4] transition-colors hover:bg-[#D9531E]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? '暫停' : simTime > 0 && simTime < physics.maxSimTime ? '繼續' : '開始碰撞'}
          </button>
          <button
            type="button"
            onClick={resetSim}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D6CEBC] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1C1917]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設
          </button>
        </div>
      </div>

      {/* Interactive 1D Track Viewport */}
      <div className="rounded-md border border-[#E5DEC9] bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-[11px] font-medium ${
                state.collided
                  ? 'border-[#2D5A43]/35 bg-[#EFF5F1] text-[#2D5A43]'
                  : 'border-[#1E3A5F]/35 bg-[#F0F4F8] text-[#1E3A5F]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  state.collided ? 'bg-[#2D5A43]' : 'bg-[#1E3A5F]'
                }`}
              />
              {state.collided ? '碰撞後 (After Collision)' : '碰撞前 (Before Collision)'}
            </span>
            <span className="font-mono text-[#6B6359]">t = {simTime.toFixed(2)} s</span>
          </div>

          <button
            type="button"
            data-askable="true"
            onClick={() =>
              ask(
                'collision-type-badge',
                '彈性碰撞 vs 非彈性碰撞 (Elastic vs Inelastic)',
                physics.collisionTypeLabel,
                'elastic-inelastic',
                `${liveSummary}；動能損失 ${physics.keLost.toFixed(1)} J (${physics.keLostPct.toFixed(1)}%)`
              )
            }
            className="group inline-flex items-center gap-2 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#D9531E]"
          >
            <span>{physics.collisionTypeLabel}</span>
            <span className="text-[11px] text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
              詢問導師 ↗
            </span>
          </button>
        </div>

        {!physics.willCollide && (
          <div className="mb-3 flex items-center gap-2 rounded-sm border border-[#9A7228]/40 bg-[#FAF5EA] px-3 py-2 text-xs text-[#1C1917]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#9A7228]" />
            <span>
              目前 <span className="font-mono font-semibold text-[#9A7228]">u₁ ({u1.toFixed(1)} m/s) ≤ u₂ ({u2.toFixed(1)} m/s)</span>，左車追唔上右車，唔會發生碰撞！請調大 u₁ 或調小 u₂（例如設 u₂ 為負數代表迎面相撞）。
            </span>
          </div>
        )}

        <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-2">
          <svg viewBox="0 0 700 185" className="w-full h-auto select-none">
            <defs>
              <marker id="arrowNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A5F" />
              </marker>
              <marker id="arrowOxblood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9B2C2C" />
              </marker>
              <marker id="arrowHermes" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D9531E" />
              </marker>
              <marker id="arrowInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1C1917" />
              </marker>
            </defs>

            {/* Archival cream paper ground */}
            <rect x={0} y={0} width={700} height={185} fill="#FCFBF8" />

            {/* Background grid ticks */}
            {Array.from({ length: 15 }).map((_, i) => {
              const gx = toSvgX(i);
              return (
                <g key={i}>
                  <line x1={gx} y1={28} x2={gx} y2={140} stroke="#EDE7DA" strokeWidth={1} strokeDasharray="3 4" />
                  <text x={gx} y={168} textAnchor="middle" fill="#8C857B" fontSize={10} fontFamily="monospace">
                    {i}m
                  </text>
                </g>
              );
            })}

            {/* Positive direction indicator */}
            <g transform="translate(560, 18)">
              <line x1={0} y1={0} x2={46} y2={0} stroke="#1C1917" strokeWidth={1.4} markerEnd="url(#arrowInk)" />
              <text x={54} y={4} fill="#6B6359" fontSize={10} fontWeight={600}>
                +x 方向
              </text>
            </g>

            {/* Frictionless Air Track */}
            <rect x={26} y={140} width={648} height={13} rx={2} fill="#F3EFE7" stroke="#A89C84" strokeWidth={1} />
            <text x={350} y={149.5} textAnchor="middle" fill="#6B6359" fontSize={8.5} letterSpacing="0.08em">
              FRICTIONLESS AIR TRACK (無摩擦氣墊導軌 • 系統合外力 = 0)
            </text>

            {/* Trolley 1 (Prussian Navy) */}
            {(() => {
              const cx = toSvgX(state.x1);
              const w = trolleyWidthPx(m1);
              const h = 42;
              const left = cx - w / 2;
              const top = 140 - h - 9;
              const vLen = Math.max(-95, Math.min(95, state.curV1 * 10));
              return (
                <g>
                  {/* Velocity vector */}
                  {Math.abs(state.curV1) > 0.08 && (
                    <g>
                      <line
                        x1={cx}
                        y1={top - 14}
                        x2={cx + vLen}
                        y2={top - 14}
                        stroke="#1E3A5F"
                        strokeWidth={2.2}
                        markerEnd="url(#arrowNavy)"
                      />
                      <text
                        x={cx + vLen / 2}
                        y={top - 22}
                        textAnchor="middle"
                        fill="#1E3A5F"
                        fontSize={11}
                        fontWeight={700}
                        fontFamily="monospace"
                      >
                        {state.collided ? 'v₁' : 'u₁'} = {state.curV1 >= 0 ? '+' : ''}
                        {state.curV1.toFixed(2)} m/s
                      </text>
                    </g>
                  )}
                  {/* Body */}
                  <rect
                    x={left}
                    y={top}
                    width={w}
                    height={h}
                    rx={3}
                    fill="#F0F4F8"
                    stroke="#1E3A5F"
                    strokeWidth={1.8}
                  />
                  <rect x={left + 3} y={top + 3} width={w - 6} height={6} rx={1} fill="#1E3A5F" opacity={0.18} />
                  <text x={cx} y={top + 24} textAnchor="middle" fill="#1C1917" fontSize={11.5} fontWeight={700}>
                    m₁ = {m1.toFixed(1)}kg
                  </text>
                  <text x={cx} y={top + 36} textAnchor="middle" fill="#1E3A5F" fontSize={9} fontFamily="monospace">
                    p₁={(m1 * state.curV1).toFixed(1)}
                  </text>
                  {/* Wheels */}
                  <circle cx={left + 13} cy={135} r={5.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.8} />
                  <circle cx={left + w - 13} cy={135} r={5.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.8} />
                </g>
              );
            })()}

            {/* Trolley 2 (Oxblood / Bordeaux) */}
            {(() => {
              const cx = toSvgX(state.x2);
              const w = trolleyWidthPx(m2);
              const h = 42;
              const left = cx - w / 2;
              const top = 140 - h - 9;
              const vLen = Math.max(-95, Math.min(95, state.curV2 * 10));
              return (
                <g>
                  {/* Velocity vector */}
                  {Math.abs(state.curV2) > 0.08 && (
                    <g>
                      <line
                        x1={cx}
                        y1={top - 14}
                        x2={cx + vLen}
                        y2={top - 14}
                        stroke="#9B2C2C"
                        strokeWidth={2.2}
                        markerEnd="url(#arrowOxblood)"
                      />
                      <text
                        x={cx + vLen / 2}
                        y={top - 22}
                        textAnchor="middle"
                        fill="#9B2C2C"
                        fontSize={11}
                        fontWeight={700}
                        fontFamily="monospace"
                      >
                        {state.collided ? 'v₂' : 'u₂'} = {state.curV2 >= 0 ? '+' : ''}
                        {state.curV2.toFixed(2)} m/s
                      </text>
                    </g>
                  )}
                  {/* Body */}
                  <rect
                    x={left}
                    y={top}
                    width={w}
                    height={h}
                    rx={3}
                    fill="#FAF0F0"
                    stroke="#9B2C2C"
                    strokeWidth={1.8}
                  />
                  <rect x={left + 3} y={top + 3} width={w - 6} height={6} rx={1} fill="#9B2C2C" opacity={0.18} />
                  <text x={cx} y={top + 24} textAnchor="middle" fill="#1C1917" fontSize={11.5} fontWeight={700}>
                    m₂ = {m2.toFixed(1)}kg
                  </text>
                  <text x={cx} y={top + 36} textAnchor="middle" fill="#9B2C2C" fontSize={9} fontFamily="monospace">
                    p₂={(m2 * state.curV2).toFixed(1)}
                  </text>
                  {/* Wheels */}
                  <circle cx={left + 13} cy={135} r={5.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.8} />
                  <circle cx={left + w - 13} cy={135} r={5.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.8} />
                </g>
              );
            })()}

            {/* Stick-together coupler indicator when e=0 after collision */}
            {state.collided && restitution <= 0.02 && (
              <g>
                <rect
                  x={(toSvgX(state.x1) + toSvgX(state.x2)) / 2 - 15}
                  y={104}
                  width={30}
                  height={13}
                  rx={2}
                  fill="#FAF5EA"
                  stroke="#9A7228"
                  strokeWidth={1.2}
                />
                <text
                  x={(toSvgX(state.x1) + toSvgX(state.x2)) / 2}
                  y={113}
                  textAnchor="middle"
                  fill="#9A7228"
                  fontSize={8}
                  fontWeight={800}
                >
                  STICK
                </text>
              </g>
            )}

            {/* Newton's 3rd Law Impulse Callout at Collision (crisp archival style, no glow) */}
            {state.flashActive && (
              <g
                data-askable="true"
                className="cursor-pointer"
                onClick={() =>
                  ask(
                    'newton-3rd-impulse-flash',
                    '牛頓第三定律作用力與反作用力 (Newton 3rd Law Impulse Pair)',
                    'F₁ on 2 = -F₂ on 1，接觸時間 Δt 相同 ⇒ 兩車所受衝量大小相等、方向相反！',
                    'newton-third-law',
                    `${liveSummary}；F_avg = ${physics.avgForce.toFixed(0)} N，Δt = ${(physics.contactDt * 1000).toFixed(0)} ms，|J| = ${physics.impulseMag.toFixed(2)} N s`
                  )
                }
              >
                <circle
                  cx={toSvgX(state.impactMidX)}
                  cy={110}
                  r={22}
                  fill="#FBF4EE"
                  fillOpacity={0.85}
                  stroke="#D9531E"
                  strokeWidth={1.2}
                  strokeDasharray="3 3"
                />
                <circle cx={toSvgX(state.impactMidX)} cy={110} r={4} fill="#D9531E" />
                {/* Equal & Opposite Force Arrows */}
                <line
                  x1={toSvgX(state.impactMidX) - 6}
                  y1={110}
                  x2={toSvgX(state.impactMidX) - 64}
                  y2={110}
                  stroke="#D9531E"
                  strokeWidth={2.8}
                  markerEnd="url(#arrowHermes)"
                />
                <line
                  x1={toSvgX(state.impactMidX) + 6}
                  y1={110}
                  x2={toSvgX(state.impactMidX) + 64}
                  y2={110}
                  stroke="#D9531E"
                  strokeWidth={2.8}
                  markerEnd="url(#arrowHermes)"
                />
                <rect
                  x={toSvgX(state.impactMidX) - 102}
                  y={16}
                  width={204}
                  height={24}
                  rx={2}
                  fill="#FBF4EE"
                  stroke="#D9531E"
                  strokeWidth={1.2}
                />
                <text
                  x={toSvgX(state.impactMidX)}
                  y={31.5}
                  textAnchor="middle"
                  fill="#1C1917"
                  fontSize={10.5}
                  fontWeight={700}
                >
                  Newton 3rd Law: F₂→₁ = −F₁→₂ ({physics.avgForce.toFixed(0)} N)
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Timeline Scrubber */}
        <div className="mt-3 flex items-center gap-3 px-1">
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C857B]">
            時間軸
          </span>
          <input
            type="range"
            min={0}
            max={physics.maxSimTime}
            step={0.01}
            value={simTime}
            onChange={(e) => {
              setIsPlaying(false);
              setSimTime(parseFloat(e.target.value));
            }}
            className="h-1.5 flex-1 cursor-pointer accent-[#D9531E]"
          />
          {physics.willCollide && (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSimTime(physics.tCollide + 0.02);
              }}
              className="rounded-sm border border-[#D6CEBC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1C1917] transition-colors hover:border-[#D9531E] hover:text-[#D9531E]"
            >
              跳到碰撞瞬間
            </button>
          )}
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Sliders Panel */}
        <div className="space-y-4 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-4 lg:col-span-5">
          <h3 className="flex items-center gap-2 font-editorial text-base font-semibold text-[#1C1917]">
            <ArrowLeftRight className="h-4 w-4 text-[#D9531E]" />
            碰撞參數控制 (Collision Parameters)
          </h3>

          {/* Trolley 1 controls */}
          <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] border-l-2 border-l-[#1E3A5F] bg-white p-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1E3A5F]">
              滑車 1 (Trolley 1 — 左側)
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#6B6359]">質量 m₁</span>
                <span className="font-mono font-semibold text-[#1E3A5F]">{m1.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={m1}
                onChange={(e) => {
                  setM1(parseFloat(e.target.value));
                  resetSim();
                }}
                className="w-full cursor-pointer accent-[#1E3A5F]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#6B6359]">初速度 u₁ (向右為正)</span>
                <span className="font-mono font-semibold text-[#1E3A5F]">+{u1.toFixed(1)} m s⁻¹</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={u1}
                onChange={(e) => {
                  setU1(parseFloat(e.target.value));
                  resetSim();
                }}
                className="w-full cursor-pointer accent-[#1E3A5F]"
              />
            </div>
          </div>

          {/* Trolley 2 controls */}
          <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] border-l-2 border-l-[#9B2C2C] bg-white p-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9B2C2C]">
              滑車 2 (Trolley 2 — 右側)
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#6B6359]">質量 m₂</span>
                <span className="font-mono font-semibold text-[#9B2C2C]">{m2.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={m2}
                onChange={(e) => {
                  setM2(parseFloat(e.target.value));
                  resetSim();
                }}
                className="w-full cursor-pointer accent-[#9B2C2C]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#6B6359]">初速度 u₂ (負值 = 向左迎撞)</span>
                <span className="font-mono font-semibold text-[#9B2C2C]">
                  {u2 >= 0 ? '+' : ''}
                  {u2.toFixed(1)} m s⁻¹
                </span>
              </div>
              <input
                type="range"
                min={-8}
                max={8}
                step={0.5}
                value={u2}
                onChange={(e) => {
                  setU2(parseFloat(e.target.value));
                  resetSim();
                }}
                className="w-full cursor-pointer accent-[#9B2C2C]"
              />
            </div>
          </div>

          {/* Restitution e selector */}
          <div className="space-y-2.5 rounded-sm border border-[#E5DEC9] border-l-2 border-l-[#9A7228] bg-white p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A7228]">
                恢復係數 e (Elasticity)
              </span>
              <span className="font-mono font-bold text-[#1C1917]">e = {restitution.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: 0, label: 'e = 0', sub: '完全非彈性' },
                { val: 0.5, label: 'e = 0.5', sub: '部分非彈性' },
                { val: 1.0, label: 'e = 1.0', sub: '完全彈性' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setRestitution(opt.val);
                    resetSim();
                  }}
                  className={`rounded-sm border px-2 py-1.5 text-center transition-colors ${
                    Math.abs(restitution - opt.val) < 0.01
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                      : 'border-[#D6CEBC] bg-[#FAF8F4] text-[#6B6359] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{opt.label}</div>
                  <div className="text-[10px]">{opt.sub}</div>
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={restitution}
              onChange={(e) => {
                setRestitution(parseFloat(e.target.value));
                resetSim();
              }}
              className="w-full cursor-pointer accent-[#9A7228]"
            />
          </div>
        </div>

        {/* Live Clickable Analytics & Force-Time Impulse Panel */}
        <div className="space-y-4 lg:col-span-7">
          {/* Post-Collision Velocity & Impulse Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'collision-v1-v2',
                  '碰撞後末速度 v₁ 與 v₂ (Post-Collision Velocities)',
                  `v₁ = ${physics.v1.toFixed(2)} m s⁻¹, v₂ = ${physics.v2.toFixed(2)} m s⁻¹`,
                  'momentum-impulse',
                  `${liveSummary}；注意正負號代表方向（負值即係反彈向左）。`
                )
              }
              className="group rounded-md border border-[#E5DEC9] bg-white p-3.5 text-left transition-colors hover:border-[#D9531E]"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                <span>碰後末速度</span>
                <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                  詢問導師 ↗
                </span>
              </div>
              <div className="mt-1.5 font-mono text-sm font-bold text-[#1E3A5F]">
                v₁ = {physics.v1 >= 0 ? '+' : ''}
                {physics.v1.toFixed(2)} m/s
              </div>
              <div className="font-mono text-sm font-bold text-[#9B2C2C]">
                v₂ = {physics.v2 >= 0 ? '+' : ''}
                {physics.v2.toFixed(2)} m/s
              </div>
            </button>

            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'collision-impulse-card',
                  '衝量 Impulse (J = FΔt = Δp)',
                  `J₁ = ${physics.impulse1.toFixed(2)} N s, J₂ = +${physics.impulse2.toFixed(2)} N s`,
                  'momentum-impulse',
                  `${liveSummary}；Δp₁ = m₁(v₁ - u₁) = ${physics.impulse1.toFixed(2)} kg m s⁻¹，Δp₂ = m₂(v₂ - u₂) = +${physics.impulse2.toFixed(2)} kg m s⁻¹。`
                )
              }
              className="group rounded-md border border-[#E5DEC9] bg-white p-3.5 text-left transition-colors hover:border-[#D9531E]"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3 w-3 text-[#9A7228]" />
                  衝量 Impulse
                </span>
                <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                  詢問導師 ↗
                </span>
              </div>
              <div className="mt-1.5 font-mono text-base font-bold text-[#1C1917]">
                ±{physics.impulseMag.toFixed(2)} N s
              </div>
              <div className="text-[11px] text-[#6B6359]">
                F_avg = {physics.avgForce.toFixed(0)} N (Δt={(physics.contactDt * 1000).toFixed(0)} ms)
              </div>
            </button>

            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'collision-newton3-card',
                  '牛頓第三定律點解導出動量守恆？',
                  'F₁ on 2 = -F₂ on 1 ⇒ F₁ on 2 Δt = -F₂ on 1 Δt ⇒ Δp₂ = -Δp₁',
                  'newton-third-law',
                  `${liveSummary}；兩車接觸時間 Δt 必然完全一樣，所以總動量變化 Δp₁ + Δp₂ = 0！`
                )
              }
              className="group rounded-md border border-[#E5DEC9] bg-white p-3.5 text-left transition-colors hover:border-[#D9531E]"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                <span className="inline-flex items-center gap-1">
                  <Scale className="h-3 w-3 text-[#2D5A43]" />
                  牛頓第三定律
                </span>
                <span className="normal-case tracking-normal text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                  詢問導師 ↗
                </span>
              </div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-[#2D5A43]">
                F₁→₂ = −F₂→₁
              </div>
              <div className="mt-0.5 text-[11px] text-[#6B6359]">
                Δp₁ + Δp₂ = <span className="font-mono font-bold text-[#2D5A43]">0.00</span>
              </div>
            </button>
          </div>

          {/* Momentum Conservation Bar & KE Conservation Bar */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Momentum Bar */}
            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'collision-momentum-bar',
                  '總動量守恆 (Conservation of Linear Momentum)',
                  `Σp_before = ${physics.pBefore.toFixed(2)} kg m s⁻¹ === Σp_after = ${physics.pAfter.toFixed(2)} kg m s⁻¹`,
                  'momentum-impulse',
                  `${liveSummary}；無論 e 係 0 定 1，只要冇外力 (no external resultant force)，總動量必然守恆！`
                )
              }
              className="group rounded-md border border-[#E5DEC9] bg-white p-3.5 text-left transition-colors hover:border-[#D9531E]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1E3A5F]">動量守恆對比 (Σp)</span>
                <span className="rounded-sm border border-[#2D5A43]/30 bg-[#EFF5F1] px-1.5 py-0.5 text-[10px] font-medium text-[#2D5A43]">
                  永遠守恆
                </span>
              </div>
              <div className="mt-2.5 space-y-2">
                <div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-[#6B6359]">Σp_before</span>
                    <span className="font-semibold text-[#1E3A5F]">
                      {physics.pBefore >= 0 ? '+' : ''}
                      {physics.pBefore.toFixed(2)} kg m s⁻¹
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#F3EFE7]">
                    <div
                      className="h-full bg-[#1E3A5F] transition-all duration-300"
                      style={{ width: `${Math.min(100, (Math.abs(physics.pBefore) / maxAbsP) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-[#6B6359]">Σp_after</span>
                    <span className="font-semibold text-[#2D5A43]">
                      {physics.pAfter >= 0 ? '+' : ''}
                      {physics.pAfter.toFixed(2)} kg m s⁻¹
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#F3EFE7]">
                    <div
                      className="h-full bg-[#2D5A43] transition-all duration-300"
                      style={{ width: `${Math.min(100, (Math.abs(physics.pAfter) / maxAbsP) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-[#8C857B]">
                <span className="font-mono">
                  前: ({physics.p1Before.toFixed(1)}) + ({physics.p2Before.toFixed(1)}) · 後: ({physics.p1After.toFixed(1)}) + ({physics.p2After.toFixed(1)})
                </span>
                <span className="text-[#6B6359] transition-colors group-hover:text-[#D9531E]">↗</span>
              </div>
            </button>

            {/* Kinetic Energy Bar */}
            <button
              type="button"
              data-askable="true"
              onClick={() =>
                ask(
                  'collision-ke-bar',
                  '動能守恆與損失 (Kinetic Energy in Elastic vs Inelastic Collisions)',
                  `ΣE_k,before = ${physics.keBefore.toFixed(1)} J → ΣE_k,after = ${physics.keAfter.toFixed(1)} J (損失 ${physics.keLostPct.toFixed(1)}%)`,
                  'elastic-inelastic',
                  `${liveSummary}；非彈性碰撞損失咗 ${physics.keLost.toFixed(1)} J 動能，轉化為熱能、聲能同形變內能（總能量仍然守恆，但動能唔守恆！）。`
                )
              }
              className="group rounded-md border border-[#E5DEC9] bg-white p-3.5 text-left transition-colors hover:border-[#D9531E]"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-semibold text-[#9B2C2C]">
                  <Flame className="h-3.5 w-3.5 text-[#D9531E]" />
                  總動能對比 (ΣE_k)
                </span>
                <span
                  className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-medium ${
                    physics.keLostPct < 0.2
                      ? 'border-[#2D5A43]/30 bg-[#EFF5F1] text-[#2D5A43]'
                      : 'border-[#9B2C2C]/30 bg-[#FAF0F0] text-[#9B2C2C]'
                  }`}
                >
                  {physics.keLostPct < 0.2 ? '動能守恆 (Elastic)' : `損失 ${physics.keLostPct.toFixed(1)}%`}
                </span>
              </div>
              <div className="mt-2.5 space-y-2">
                <div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-[#6B6359]">ΣE_k,before</span>
                    <span className="font-semibold text-[#9A7228]">{physics.keBefore.toFixed(1)} J</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#F3EFE7]">
                    <div
                      className="h-full bg-[#9A7228] transition-all duration-300"
                      style={{ width: `${Math.min(100, (physics.keBefore / maxKE) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-[#6B6359]">ΣE_k,after</span>
                    <span className="font-semibold text-[#9B2C2C]">{physics.keAfter.toFixed(1)} J</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#F3EFE7]">
                    <div
                      className="h-full bg-[#9B2C2C] transition-all duration-300"
                      style={{ width: `${Math.min(100, (physics.keAfter / maxKE) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-[#6B6359]">
                <span>
                  損失動能：<span className="font-mono font-semibold text-[#9B2C2C]">{physics.keLost.toFixed(1)} J</span>（轉為熱/聲/形變）
                </span>
                <span className="transition-colors group-hover:text-[#D9531E]">↗</span>
              </div>
            </button>
          </div>

          {/* Force-Time Impulse Curve */}
          <div
            data-askable="true"
            onClick={() =>
              ask(
                'collision-ft-graph',
                '力-時間圖像面積 = 衝量 (Force–Time Graph Area = Δp)',
                `面積 Area = ∫F dt = Δp = ±${physics.impulseMag.toFixed(2)} N s`,
                'momentum-impulse',
                `${liveSummary}；峰值力 F_peak = ${physics.peakForce.toFixed(0)} N，接觸時間 Δt = ${(physics.contactDt * 1000).toFixed(0)} ms。留意藍線 (+F₁→₂) 與紅線 (-F₂→₁) 上下對稱！`
              )
            }
            className="group cursor-pointer rounded-md border border-[#E5DEC9] bg-white p-3.5 transition-colors hover:border-[#D9531E]"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h4 className="font-editorial text-sm font-semibold text-[#1C1917]">
                  Force–Time Impulse Curve (F–t 圖像：面積 Area = Δp)
                </h4>
                <p className="text-[11px] text-[#6B6359]">
                  點擊了解點解安全氣囊延長 Δt 可以減細峰值力 F_peak ·{' '}
                  <span className="text-[#6B6359] transition-colors group-hover:text-[#D9531E]">
                    詢問導師 ↗
                  </span>
                </p>
              </div>
              <span className="rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#1C1917]">
                Area = {physics.impulseMag.toFixed(2)} N s
              </span>
            </div>

            <div className="rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-1.5">
              <svg viewBox={`0 0 ${ftGraph.W} ${ftGraph.H}`} className="h-36 w-full">
                <rect x={0} y={0} width={ftGraph.W} height={ftGraph.H} fill="#FCFBF8" />
                {/* Subtle horizontal guides */}
                <line
                  x1={ftGraph.padL}
                  y1={ftGraph.padT + 8}
                  x2={ftGraph.W - ftGraph.padR}
                  y2={ftGraph.padT + 8}
                  stroke="#EDE7DA"
                  strokeWidth={1}
                />
                <line
                  x1={ftGraph.padL}
                  y1={ftGraph.H - ftGraph.padB - 8}
                  x2={ftGraph.W - ftGraph.padR}
                  y2={ftGraph.H - ftGraph.padB - 8}
                  stroke="#EDE7DA"
                  strokeWidth={1}
                />
                {/* Zero axis */}
                <line
                  x1={ftGraph.padL}
                  y1={ftGraph.midY}
                  x2={ftGraph.W - ftGraph.padR}
                  y2={ftGraph.midY}
                  stroke="#1C1917"
                  strokeWidth={1.2}
                />
                {/* Y axis */}
                <line
                  x1={ftGraph.padL}
                  y1={ftGraph.padT}
                  x2={ftGraph.padL}
                  y2={ftGraph.H - ftGraph.padB}
                  stroke="#1C1917"
                  strokeWidth={1.2}
                />
                {/* Shaded areas */}
                <path d={ftGraph.posArea} fill="#1E3A5F" fillOpacity={0.14} />
                <path d={ftGraph.negArea} fill="#9B2C2C" fillOpacity={0.14} />
                {/* Curves */}
                <path d={ftGraph.posLine} fill="none" stroke="#1E3A5F" strokeWidth={2.1} />
                <path d={ftGraph.negLine} fill="none" stroke="#9B2C2C" strokeWidth={2.1} strokeDasharray="4 2" />

                {/* Labels */}
                <text x={ftGraph.padL - 5} y={ftGraph.padT + 8} textAnchor="end" fill="#1E3A5F" fontSize={9.5} fontFamily="monospace">
                  +{physics.peakForce.toFixed(0)}N
                </text>
                <text x={ftGraph.padL - 5} y={ftGraph.midY + 3} textAnchor="end" fill="#6B6359" fontSize={9.5} fontFamily="monospace">
                  0
                </text>
                <text x={ftGraph.padL - 5} y={ftGraph.H - ftGraph.padB - 2} textAnchor="end" fill="#9B2C2C" fontSize={9.5} fontFamily="monospace">
                  -{physics.peakForce.toFixed(0)}N
                </text>
                <text x={(ftGraph.startX + ftGraph.endX) / 2} y={ftGraph.midY - 12} textAnchor="middle" fill="#1E3A5F" fontSize={9.5} fontWeight={700}>
                  +Δp₂ = +{physics.impulseMag.toFixed(1)} N s (F₁→₂)
                </text>
                <text x={(ftGraph.startX + ftGraph.endX) / 2} y={ftGraph.midY + 20} textAnchor="middle" fill="#9B2C2C" fontSize={9.5} fontWeight={700}>
                  −Δp₁ = −{physics.impulseMag.toFixed(1)} N s (F₂→₁)
                </text>
                <text x={(ftGraph.startX + ftGraph.endX) / 2} y={ftGraph.H - 6} textAnchor="middle" fill="#6B6359" fontSize={9.5} fontFamily="monospace">
                  接觸時間 Δt = {(physics.contactDt * 1000).toFixed(0)} ms
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollisionMomentumLab;
