import React from 'react';
import { AskContext, MCQDiagramSpec, TopicId } from '../types/physics';

interface MCQDiagramProps {
  spec: MCQDiagramSpec;
  topicId: TopicId;
  onAsk?: (ctx: AskContext) => void;
}

const DIAGRAM_META: Record<MCQDiagramSpec['type'], { title: string; conceptKey: string }> = {
  'vt-graph': { title: 'Velocity–Time Graph (v–t 圖像)', conceptKey: 'vt-graph' },
  'st-graph': { title: 'Displacement–Time Graph (s–t 圖像)', conceptKey: 'suvat' },
  projectile: { title: 'Projectile Trajectory (拋體運動軌跡)', conceptKey: 'projectile' },
  'inclined-plane': { title: 'Inclined Plane Free-Body Diagram (斜面受力分解)', conceptKey: 'vector-resolution' },
  'beam-moments': { title: 'Beam & Principle of Moments (均勻橫樑力矩平衡)', conceptKey: 'moments' },
  'stress-strain': { title: 'Stress–Strain Graph (應力–應變曲線)', conceptKey: 'young-modulus' },
  'stokes-sphere': { title: "Falling Sphere & Stokes' Law (落球黏滯阻力受力)", conceptKey: 'stokes-law' },
  collision: { title: '1D Trolley Collision (一維碰撞動量守恆)', conceptKey: 'momentum-impulse' },
  'standing-wave': { title: 'Stationary Wave on a String (弦上駐波)', conceptKey: 'standing-waves' },
  'circuit-divider': { title: 'Potential Divider Circuit (分壓器電路)', conceptKey: 'potential-divider' },
  'emf-graph': { title: 'Terminal p.d. vs Current Graph (V–I 內阻圖)', conceptKey: 'emf-internal-resistance' },
  photoelectric: { title: 'Photoelectric E_k,max vs f Graph (光電效應圖)', conceptKey: 'photoelectric' },
};

function numParam(params: Record<string, number | string> | undefined, keys: string[], fallback: number): number {
  if (!params) return fallback;
  for (const k of keys) {
    const val = params[k];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) return Number(val);
  }
  return fallback;
}

function strParam(params: Record<string, number | string> | undefined, keys: string[], fallback: string): string {
  if (!params) return fallback;
  for (const k of keys) {
    const val = params[k];
    if (typeof val === 'string' && val.trim() !== '') return val;
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  }
  return fallback;
}

export const MCQDiagram: React.FC<MCQDiagramProps> = ({ spec, topicId, onAsk }) => {
  const meta = DIAGRAM_META[spec.type];
  const p = spec.params;

  const handleAsk = () => {
    if (!onAsk) return;
    const paramSummary = p
      ? Object.entries(p)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')
      : '';
    onAsk({
      id: `mcq-diagram-${spec.type}`,
      topicId,
      title: meta.title,
      snippet: spec.caption || `題目附圖：${meta.title}`,
      sourceType: 'mcq-stem',
      conceptKey: meta.conceptKey,
      extraContext: `圖片類型：${spec.type}${spec.caption ? `；圖說：${spec.caption}` : ''}${paramSummary ? `；參數：${paramSummary}` : ''}`,
    });
  };

  const renderSvg = () => {
    switch (spec.type) {
      case 'vt-graph': {
        const vPeak = numParam(p, ['vMax', 'v', 'maxV'], 20);
        const t1 = numParam(p, ['t1', 'tAcc'], 4);
        const t2 = numParam(p, ['t2', 'tConst'], 10);
        const t3 = numParam(p, ['t3', 'tTotal', 't'], 14);
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {/* Grid */}
            {[40, 80, 120].map((y) => (
              <line key={y} x1={48} y1={y} x2={330} y2={y} stroke="#EDE7DA" strokeWidth={1} />
            ))}
            {/* Axes */}
            <line x1={48} y1={22} x2={48} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            <line x1={48} y1={160} x2={336} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            {/* Shaded area (flat archival tint) */}
            <polygon points="48,160 128,48 242,48 310,160" fill="#1E3A5F" fillOpacity={0.1} />
            {/* Graph line */}
            <polyline points="48,160 128,48 242,48 310,160" fill="none" stroke="#1E3A5F" strokeWidth={2.4} />
            {/* Drop dashed lines */}
            <line x1={128} y1={48} x2={128} y2={160} stroke="#A89C84" strokeDasharray="3 3" />
            <line x1={242} y1={48} x2={242} y2={160} stroke="#A89C84" strokeDasharray="3 3" />
            {/* Labels */}
            <text x={14} y={24} fill="#1C1917" fontSize={10.5} fontWeight={600}>v / m s⁻¹</text>
            <text x={334} y={182} textAnchor="end" fill="#1C1917" fontSize={10.5} fontWeight={600}>t / s</text>
            <text x={42} y={52} textAnchor="end" fill="#1E3A5F" fontSize={10} fontFamily="monospace" fontWeight={700}>{vPeak}</text>
            <text x={42} y={163} textAnchor="end" fill="#6B6359" fontSize={10} fontFamily="monospace">0</text>
            <text x={128} y={174} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">{t1}</text>
            <text x={242} y={174} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">{t2}</text>
            <text x={310} y={174} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">{t3}</text>
            <text x={185} y={114} textAnchor="middle" fill="#1E3A5F" fontSize={10.5} fontWeight={700}>Area = Displacement s</text>
            <text x={82} y={84} fill="#D9531E" fontSize={9.5} fontWeight={700} transform="rotate(-54 82 84)">Grad = a</text>
          </svg>
        );
      }

      case 'st-graph': {
        const sMax = numParam(p, ['sMax', 's', 'height'], 45);
        const tEnd = numParam(p, ['tMax', 't'], 6);
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {[45, 85, 125].map((y) => (
              <line key={y} x1={48} y1={y} x2={330} y2={y} stroke="#EDE7DA" strokeWidth={1} />
            ))}
            <line x1={48} y1={22} x2={48} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            <line x1={48} y1={160} x2={336} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            {/* Smooth accelerating curve then constant velocity then rest */}
            <path d="M 48,160 Q 115,152 162,92 L 240,48 L 315,48" fill="none" stroke="#1E3A5F" strokeWidth={2.4} />
            {/* Tangent line showing instantaneous velocity */}
            <line x1={122} y1={142} x2={202} y2={42} stroke="#D9531E" strokeWidth={1.5} strokeDasharray="4 3" />
            <circle cx={162} cy={92} r={3.8} fill="#D9531E" />
            <text x={198} y={64} fill="#D9531E" fontSize={9.5} fontWeight={700}>Tangent = v</text>
            <text x={278} y={40} textAnchor="middle" fill="#6B6359" fontSize={9.5}>v = 0 (at rest)</text>
            <text x={14} y={24} fill="#1C1917" fontSize={10.5} fontWeight={600}>s / m</text>
            <text x={334} y={182} textAnchor="end" fill="#1C1917" fontSize={10.5} fontWeight={600}>t / s</text>
            <text x={42} y={52} textAnchor="end" fill="#1E3A5F" fontSize={10} fontFamily="monospace" fontWeight={700}>{sMax}</text>
            <text x={315} y={174} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">{tEnd}</text>
          </svg>
        );
      }

      case 'projectile': {
        const u = numParam(p, ['u', 'speed', 'v0'], 25);
        const angle = numParam(p, ['angle', 'theta'], 35);
        const height = numParam(p, ['h', 'height'], 0);
        const launchY = height > 0 ? 112 : 158;
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <defs>
              <marker id="mcqArrNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A5F" />
              </marker>
              <marker id="mcqArrHermes" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D9531E" />
              </marker>
            </defs>
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {/* Ground */}
            <line x1={20} y1={158} x2={340} y2={158} stroke="#1C1917" strokeWidth={1.8} />
            {height > 0 && (
              <rect x={24} y={launchY} width={44} height={158 - launchY} fill="#F3EFE7" stroke="#A89C84" strokeWidth={1.4} />
            )}
            {/* Parabolic trajectory */}
            <path
              d={`M 68,${launchY} Q 186,18 308,158`}
              fill="none"
              stroke="#1E3A5F"
              strokeWidth={2.2}
              strokeDasharray="6 4"
            />
            {/* Launch vector u */}
            <line x1={68} y1={launchY} x2={122} y2={launchY - 42} stroke="#1E3A5F" strokeWidth={2.2} markerEnd="url(#mcqArrNavy)" />
            {/* Horizontal reference & angle arc */}
            <line x1={68} y1={launchY} x2={132} y2={launchY} stroke="#A89C84" strokeWidth={1.2} strokeDasharray="3 2" />
            <path d={`M 96,${launchY} A 28 28 0 0 0 90,${launchY - 17}`} fill="none" stroke="#9A7228" strokeWidth={1.4} />
            <text x={100} y={launchY - 5} fill="#9A7228" fontSize={10} fontFamily="monospace" fontWeight={700}>{angle}°</text>
            <text x={92} y={launchY - 40} fill="#1E3A5F" fontSize={10.5} fontWeight={700} fontFamily="monospace">
              u = {u} m s⁻¹
            </text>
            {/* Peak marker */}
            <circle cx={187} cy={height > 0 ? 75 : 88} r={3.8} fill="#D9531E" />
            <line x1={187} y1={height > 0 ? 75 : 88} x2={232} y2={height > 0 ? 75 : 88} stroke="#D9531E" strokeWidth={2} markerEnd="url(#mcqArrHermes)" />
            <text x={208} y={height > 0 ? 66 : 79} textAnchor="middle" fill="#D9531E" fontSize={9.5} fontFamily="monospace" fontWeight={700}>
              v_y=0, v_x=u cosθ
            </text>
            {/* Range */}
            <text x={188} y={176} textAnchor="middle" fill="#6B6359" fontSize={10}>
              Horizontal Range R (a_x = 0, a_y = −g)
            </text>
          </svg>
        );
      }

      case 'inclined-plane': {
        const angle = numParam(p, ['angle', 'theta'], 30);
        const mass = numParam(p, ['m', 'mass'], 4);
        return (
          <svg viewBox="0 0 360 205" className="h-auto w-full max-w-md">
            <defs>
              <marker id="incNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A5F" />
              </marker>
              <marker id="incOxblood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9B2C2C" />
              </marker>
              <marker id="incBrass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A7228" />
              </marker>
              <marker id="incForest" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2D5A43" />
              </marker>
            </defs>
            <rect x={0} y={0} width={360} height={205} fill="#FCFBF8" />
            {/* Ramp triangle */}
            <polygon points="40,175 315,175 315,52" fill="#F3EFE7" stroke="#A89C84" strokeWidth={1.6} />
            <path d="M 88,175 A 48 48 0 0 0 84,155" fill="none" stroke="#9A7228" strokeWidth={1.5} />
            <text x={98} y={168} fill="#9A7228" fontSize={11} fontWeight={700} fontFamily="monospace">θ = {angle}°</text>

            {/* Block & Forces rotated into ramp frame */}
            <g transform="translate(185, 110)">
              <g transform="rotate(-24.1)">
                <rect x={-26} y={-28} width={52} height={28} rx={2} fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.8} />
                <text x={0} y={-10} textAnchor="middle" fill="#1C1917" fontSize={10} fontWeight={700}>{mass} kg</text>
                {/* Normal Reaction R */}
                <line x1={0} y1={-14} x2={0} y2={-66} stroke="#2D5A43" strokeWidth={2} markerEnd="url(#incForest)" />
                <text x={8} y={-56} fill="#2D5A43" fontSize={10.5} fontWeight={700}>R</text>
                {/* Friction up slope */}
                <line x1={0} y1={-14} x2={54} y2={-14} stroke="#1E3A5F" strokeWidth={1.9} markerEnd="url(#incNavy)" />
                <text x={58} y={-18} fill="#1E3A5F" fontSize={10} fontWeight={700}>F_f</text>
                {/* mg sinθ down slope */}
                <line x1={0} y1={-14} x2={-58} y2={-14} stroke="#9A7228" strokeWidth={1.9} strokeDasharray="4 2" markerEnd="url(#incBrass)" />
                <text x={-62} y={-20} textAnchor="end" fill="#9A7228" fontSize={9.5} fontWeight={700}>mg sinθ</text>
                {/* mg cosθ perp */}
                <line x1={0} y1={-14} x2={0} y2={42} stroke="#9A7228" strokeWidth={1.7} strokeDasharray="4 2" markerEnd="url(#incBrass)" />
                <text x={8} y={44} fill="#9A7228" fontSize={9.5}>mg cosθ</text>
              </g>
              {/* True vertical Weight mg */}
              <line x1={-6} y1={-13} x2={-6} y2={58} stroke="#9B2C2C" strokeWidth={2.2} markerEnd="url(#incOxblood)" />
              <text x={-12} y={62} textAnchor="end" fill="#9B2C2C" fontSize={10.5} fontWeight={700}>W = mg</text>
            </g>
          </svg>
        );
      }

      case 'beam-moments': {
        const lTotal = numParam(p, ['L', 'length'], 4.0);
        const f1 = numParam(p, ['F1', 'load1'], 30);
        const f2 = numParam(p, ['F2', 'load2', 'W'], 20);
        return (
          <svg viewBox="0 0 360 190" className="h-auto w-full max-w-md">
            <defs>
              <marker id="bmOxblood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9B2C2C" />
              </marker>
              <marker id="bmBrass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A7228" />
              </marker>
              <marker id="bmForest" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2D5A43" />
              </marker>
            </defs>
            <rect x={0} y={0} width={360} height={190} fill="#FCFBF8" />
            {/* Beam */}
            <rect x={42} y={84} width={276} height={14} rx={2} fill="#F3EFE7" stroke="#1C1917" strokeWidth={1.5} />
            {/* Pivot */}
            <polygon points="150,98 134,132 166,132" fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.5} />
            <text x={150} y={146} textAnchor="middle" fill="#1E3A5F" fontSize={10} fontWeight={700}>Pivot</text>
            {/* Upward reaction R at pivot */}
            <line x1={150} y1={84} x2={150} y2={34} stroke="#2D5A43" strokeWidth={2.1} markerEnd="url(#bmForest)" />
            <text x={158} y={44} fill="#2D5A43" fontSize={10.5} fontWeight={700}>R</text>
            {/* Left force F1 */}
            <line x1={76} y1={98} x2={76} y2={150} stroke="#9B2C2C" strokeWidth={2.1} markerEnd="url(#bmOxblood)" />
            <text x={76} y={165} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">F₁ = {f1} N</text>
            {/* Centre of gravity / Right force F2 */}
            <line x1={256} y1={98} x2={256} y2={150} stroke="#9A7228" strokeWidth={2.1} markerEnd="url(#bmBrass)" />
            <text x={256} y={165} textAnchor="middle" fill="#9A7228" fontSize={10} fontWeight={700} fontFamily="monospace">F₂ = {f2} N</text>
            {/* Distance annotations */}
            <line x1={76} y1={72} x2={150} y2={72} stroke="#1E3A5F" strokeWidth={1.3} />
            <text x={113} y={66} textAnchor="middle" fill="#1E3A5F" fontSize={9.5} fontFamily="monospace">d₁</text>
            <line x1={150} y1={72} x2={256} y2={72} stroke="#1E3A5F" strokeWidth={1.3} />
            <text x={203} y={66} textAnchor="middle" fill="#1E3A5F" fontSize={9.5} fontFamily="monospace">d₂ (L={lTotal}m)</text>
          </svg>
        );
      }

      case 'stress-strain': {
        const label = strParam(p, ['material', 'label'], 'Ductile vs Brittle');
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {[50, 90, 130].map((y) => (
              <line key={y} x1={52} y1={y} x2={336} y2={y} stroke="#EDE7DA" strokeWidth={1} />
            ))}
            <line x1={52} y1={22} x2={52} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            <line x1={52} y1={160} x2={336} y2={160} stroke="#1C1917" strokeWidth={1.5} />
            {/* Brittle curve */}
            <line x1={52} y1={160} x2={116} y2={38} stroke="#9B2C2C" strokeWidth={2.2} />
            <text x={122} y={40} fill="#9B2C2C" fontSize={9.5} fontWeight={700}>Brittle (脆性 ×)</text>
            {/* Ductile curve */}
            <path d="M 52,160 L 128,74 Q 158,52 195,58 Q 248,66 292,88" fill="none" stroke="#1E3A5F" strokeWidth={2.4} />
            <circle cx={128} cy={74} r={3.5} fill="#D9531E" />
            <text x={135} y={84} fill="#D9531E" fontSize={9} fontWeight={700}>Limit P</text>
            <text x={218} y={50} fill="#1E3A5F" fontSize={9.5} fontWeight={700}>UTS</text>
            <text x={295} y={96} fill="#1E3A5F" fontSize={9}>Fracture</text>
            {/* Labels */}
            <text x={12} y={24} fill="#1C1917" fontSize={10} fontWeight={600}>Stress σ</text>
            <text x={334} y={180} textAnchor="end" fill="#1C1917" fontSize={10} fontWeight={600}>Strain ε ({label})</text>
            <text x={106} y={136} fill="#9A7228" fontSize={9.5} fontWeight={700}>Gradient = E</text>
          </svg>
        );
      }

      case 'stokes-sphere': {
        const radiusMm = numParam(p, ['r', 'radius'], 2.0);
        return (
          <svg viewBox="0 0 360 205" className="h-auto w-full max-w-md">
            <defs>
              <marker id="stForest" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2D5A43" />
              </marker>
              <marker id="stNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A5F" />
              </marker>
              <marker id="stOxblood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9B2C2C" />
              </marker>
            </defs>
            <rect x={0} y={0} width={360} height={205} fill="#FCFBF8" />
            {/* Viscous Fluid Cylinder */}
            <rect x={95} y={18} width={170} height={172} rx={4} fill="#F0F4F8" fillOpacity={0.7} stroke="#1E3A5F" strokeWidth={1.3} />
            {/* Laminar streamlines */}
            {[125, 235].map((sx) => (
              <path
                key={sx}
                d={`M ${sx},178 C ${sx},132 ${sx < 180 ? sx - 12 : sx + 12},105 ${sx},26`}
                fill="none"
                stroke="#1E3A5F"
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.4}
              />
            ))}
            {/* Sphere */}
            <circle cx={180} cy={104} r={22} fill="#F3EFE7" stroke="#1C1917" strokeWidth={1.6} />
            <text x={180} y={107} textAnchor="middle" fill="#1C1917" fontSize={9.5} fontWeight={700} fontFamily="monospace">
              r={radiusMm}mm
            </text>
            {/* Upthrust U */}
            <line x1={170} y1={82} x2={170} y2={38} stroke="#2D5A43" strokeWidth={2.1} markerEnd="url(#stForest)" />
            <text x={162} y={48} textAnchor="end" fill="#2D5A43" fontSize={10} fontWeight={700}>U = ρVg</text>
            {/* Viscous Drag F */}
            <line x1={190} y1={82} x2={190} y2={32} stroke="#1E3A5F" strokeWidth={2.1} markerEnd="url(#stNavy)" />
            <text x={198} y={44} fill="#1E3A5F" fontSize={10} fontWeight={700}>F = 6πηrv</text>
            {/* Weight W */}
            <line x1={180} y1={126} x2={180} y2={178} stroke="#9B2C2C" strokeWidth={2.3} markerEnd="url(#stOxblood)" />
            <text x={190} y={172} fill="#9B2C2C" fontSize={10.5} fontWeight={700}>W = mg</text>
            <text x={350} y={106} textAnchor="end" fill="#6B6359" fontSize={9.5}>Terminal v:</text>
            <text x={350} y={120} textAnchor="end" fill="#9A7228" fontSize={9.5} fontWeight={700} fontFamily="monospace">W = U + F</text>
          </svg>
        );
      }

      case 'collision': {
        const m1 = numParam(p, ['m1'], 3);
        const u1 = numParam(p, ['u1'], 6);
        const m2 = numParam(p, ['m2'], 2);
        const u2 = numParam(p, ['u2'], 0);
        return (
          <svg viewBox="0 0 360 165" className="h-auto w-full max-w-md">
            <defs>
              <marker id="colNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A5F" />
              </marker>
              <marker id="colOxblood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9B2C2C" />
              </marker>
            </defs>
            <rect x={0} y={0} width={360} height={165} fill="#FCFBF8" />
            <line x1={20} y1={128} x2={340} y2={128} stroke="#1C1917" strokeWidth={1.8} />
            {/* Trolley 1 */}
            <rect x={62} y={84} width={66} height={36} rx={3} fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.8} />
            <text x={95} y={106} textAnchor="middle" fill="#1C1917" fontSize={10.5} fontWeight={700}>{m1} kg</text>
            <circle cx={75} cy={123} r={4.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.5} />
            <circle cx={115} cy={123} r={4.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.5} />
            <line x1={72} y1={66} x2={132} y2={66} stroke="#1E3A5F" strokeWidth={2.1} markerEnd="url(#colNavy)" />
            <text x={102} y={56} textAnchor="middle" fill="#1E3A5F" fontSize={10} fontWeight={700} fontFamily="monospace">u₁ = {u1} m s⁻¹</text>
            {/* Trolley 2 */}
            <rect x={224} y={84} width={66} height={36} rx={3} fill="#FAF0F0" stroke="#9B2C2C" strokeWidth={1.8} />
            <text x={257} y={106} textAnchor="middle" fill="#1C1917" fontSize={10.5} fontWeight={700}>{m2} kg</text>
            <circle cx={237} cy={123} r={4.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.5} />
            <circle cx={277} cy={123} r={4.5} fill="#FAF8F4" stroke="#1C1917" strokeWidth={1.5} />
            {u2 !== 0 ? (
              <>
                <line
                  x1={257}
                  y1={66}
                  x2={257 + (u2 > 0 ? 45 : -45)}
                  y2={66}
                  stroke="#9B2C2C"
                  strokeWidth={2.1}
                  markerEnd="url(#colOxblood)"
                />
                <text x={257} y={56} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">u₂ = {u2} m s⁻¹</text>
              </>
            ) : (
              <text x={257} y={64} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">u₂ = 0 (at rest)</text>
            )}
            <text x={180} y={150} textAnchor="middle" fill="#6B6359" fontSize={10}>
              Σp_before = Σp_after (m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂)
            </text>
          </svg>
        );
      }

      case 'standing-wave': {
        const n = Math.max(1, Math.min(5, Math.round(numParam(p, ['n', 'harmonic', 'loops'], 3))));
        const L = numParam(p, ['L', 'length'], 1.2);
        const sx = 34;
        const ex = 326;
        const span = ex - sx;
        const midY = 92;
        const amp = 42;
        const posPts: string[] = [];
        const negPts: string[] = [];
        for (let i = 0; i <= 90; i++) {
          const f = i / 90;
          const x = sx + f * span;
          const s = Math.sin(n * Math.PI * f);
          posPts.push(`${x.toFixed(1)},${(midY - amp * s).toFixed(1)}`);
          negPts.push(`${x.toFixed(1)},${(midY + amp * s).toFixed(1)}`);
        }
        return (
          <svg viewBox="0 0 360 185" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={185} fill="#FCFBF8" />
            <line x1={sx} y1={midY} x2={ex} y2={midY} stroke="#A89C84" strokeDasharray="4 3" />
            <path d={`M ${posPts.join(' L ')}`} fill="none" stroke="#1E3A5F" strokeWidth={2.4} />
            <path d={`M ${negPts.join(' L ')}`} fill="none" stroke="#1E3A5F" strokeWidth={1.5} strokeDasharray="5 3" opacity={0.48} />
            {Array.from({ length: n + 1 }).map((_, idx) => {
              const nx = sx + (idx / n) * span;
              return (
                <g key={idx}>
                  <circle cx={nx} cy={midY} r={3.8} fill="#9B2C2C" />
                  <text x={nx} y={midY + 16} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700}>N</text>
                </g>
              );
            })}
            {Array.from({ length: n }).map((_, idx) => {
              const ax = sx + ((idx + 0.5) / n) * span;
              return (
                <text key={idx} x={ax} y={midY - amp - 8} textAnchor="middle" fill="#9A7228" fontSize={10} fontWeight={700}>A</text>
              );
            })}
            {/* λ/2 bracket */}
            <line x1={sx} y1={146} x2={sx + span / n} y2={146} stroke="#1C1917" strokeWidth={1.4} />
            <text x={sx + span / (2 * n)} y={160} textAnchor="middle" fill="#1C1917" fontSize={10} fontWeight={700} fontFamily="monospace">λ/2</text>
            <text x={180} y={176} textAnchor="middle" fill="#6B6359" fontSize={10} fontFamily="monospace">
              L = {L} m ({n} loops → λ = 2L/{n})
            </text>
          </svg>
        );
      }

      case 'circuit-divider': {
        const vin = numParam(p, ['Vin', 'V', 'vIn'], 12);
        const r1 = strParam(p, ['R1', 'top'], 'R₁');
        const r2 = strParam(p, ['R2', 'bottom', 'sensor'], 'LDR / R₂');
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            <line x1={54} y1={24} x2={270} y2={24} stroke="#9B2C2C" strokeWidth={1.8} />
            <text x={54} y={16} fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">+V_in = {vin} V</text>
            <line x1={54} y1={172} x2={270} y2={172} stroke="#1C1917" strokeWidth={1.8} />
            <text x={54} y={186} fill="#6B6359" fontSize={10} fontFamily="monospace">0 V</text>
            <line x1={144} y1={24} x2={144} y2={172} stroke="#1C1917" strokeWidth={1.8} />
            {/* R1 */}
            <rect x={130} y={42} width={28} height={42} rx={2} fill="#F3EFE7" stroke="#1C1917" strokeWidth={1.6} />
            <text x={122} y={67} textAnchor="end" fill="#1C1917" fontSize={10} fontWeight={700}>{r1}</text>
            {/* R2 / Sensor */}
            <rect x={130} y={114} width={28} height={42} rx={2} fill="#F0F4F8" stroke="#1E3A5F" strokeWidth={1.6} />
            <text x={122} y={139} textAnchor="end" fill="#1E3A5F" fontSize={10} fontWeight={700}>{r2}</text>
            {/* Vout tap */}
            <circle cx={144} cy={98} r={3.5} fill="#D9531E" />
            <line x1={144} y1={98} x2={242} y2={98} stroke="#1E3A5F" strokeWidth={1.7} />
            <circle cx={242} cy={98} r={3.5} fill="#1E3A5F" />
            <circle cx={242} cy={172} r={3.5} fill="#1C1917" />
            <line x1={242} y1={104} x2={242} y2={166} stroke="#1E3A5F" strokeWidth={1.3} strokeDasharray="3 3" />
            <text x={252} y={139} fill="#1E3A5F" fontSize={11} fontWeight={700} fontFamily="monospace">V_out</text>
          </svg>
        );
      }

      case 'emf-graph': {
        const emfVal = numParam(p, ['emf', 'E', 'V0'], 9.0);
        const iMax = numParam(p, ['iMax', 'Imax'], 4.5);
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {[60, 100, 130].map((y) => (
              <line key={y} x1={52} y1={y} x2={330} y2={y} stroke="#EDE7DA" strokeWidth={1} />
            ))}
            <line x1={52} y1={22} x2={52} y2={158} stroke="#1C1917" strokeWidth={1.5} />
            <line x1={52} y1={158} x2={330} y2={158} stroke="#1C1917" strokeWidth={1.5} />
            {/* Straight line V = -rI + ε */}
            <line x1={52} y1={42} x2={288} y2={158} stroke="#9B2C2C" strokeWidth={2.4} />
            <circle cx={52} cy={42} r={4.2} fill="#1E3A5F" />
            <text x={62} y={40} fill="#1E3A5F" fontSize={10} fontWeight={700} fontFamily="monospace">
              y-int = ε ({emfVal} V)
            </text>
            {/* Gradient triangle */}
            <polyline points="120,75 120,126 223,126" fill="none" stroke="#9A7228" strokeWidth={1.5} strokeDasharray="3 2" />
            <text x={176} y={96} fill="#9A7228" fontSize={10} fontWeight={700}>Gradient = −r</text>
            <text x={14} y={24} fill="#1C1917" fontSize={10} fontWeight={600}>V / V</text>
            <text x={328} y={178} textAnchor="end" fill="#1C1917" fontSize={10} fontWeight={600}>I / A</text>
            <text x={288} y={173} textAnchor="middle" fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">{iMax}</text>
          </svg>
        );
      }

      case 'photoelectric': {
        const f0 = numParam(p, ['f0', 'threshold'], 5.0);
        const phi = numParam(p, ['phi', 'workFunction'], 2.1);
        return (
          <svg viewBox="0 0 360 195" className="h-auto w-full max-w-md">
            <rect x={0} y={0} width={360} height={195} fill="#FCFBF8" />
            {[40, 75, 145].map((y) => (
              <line key={y} x1={54} y1={y} x2={332} y2={y} stroke="#EDE7DA" strokeWidth={1} />
            ))}
            {/* Axes with negative y-axis */}
            <line x1={54} y1={18} x2={54} y2={176} stroke="#1C1917" strokeWidth={1.5} />
            <line x1={54} y1={110} x2={332} y2={110} stroke="#1C1917" strokeWidth={1.5} />
            {/* Extrapolated dashed line */}
            <line x1={54} y1={164} x2={148} y2={110} stroke="#A89C84" strokeWidth={1.7} strokeDasharray="4 3" />
            {/* Real line */}
            <line x1={148} y1={110} x2={308} y2={20} stroke="#1E3A5F" strokeWidth={2.4} />
            {/* Intercepts */}
            <circle cx={148} cy={110} r={4.2} fill="#9B2C2C" />
            <text x={152} y={128} fill="#9B2C2C" fontSize={10} fontWeight={700} fontFamily="monospace">
              f₀ = {f0}×10¹⁴ Hz
            </text>
            <circle cx={54} cy={164} r={4.2} fill="#D9531E" />
            <text x={64} y={168} fill="#D9531E" fontSize={10} fontWeight={700} fontFamily="monospace">
              −φ (−{phi} eV)
            </text>
            {/* Gradient label */}
            <text x={248} y={76} fill="#9A7228" fontSize={10} fontWeight={700}>Gradient = h</text>
            <text x={12} y={24} fill="#1C1917" fontSize={10} fontWeight={600}>E_k,max</text>
            <text x={332} y={125} textAnchor="end" fill="#1C1917" fontSize={10} fontWeight={600}>f / Hz</text>
          </svg>
        );
      }
    }
  };

  return (
    <div className="my-3 rounded-md border border-[#E5DEC9] bg-[#FAF8F4] p-3.5">
      <div className="flex flex-col items-center rounded-sm border border-[#E5DEC9] bg-[#FCFBF8] p-2">
        {renderSvg()}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DEC9] pt-2">
        <span className="text-xs text-[#6B6359]">
          {spec.caption || meta.title}
        </span>

        {onAsk && (
          <button
            type="button"
            data-askable="true"
            onClick={handleAsk}
            className="inline-flex items-center gap-1 rounded-sm border border-[#D6CEBC] bg-white px-2.5 py-1 text-xs font-medium text-[#6B6359] transition-colors hover:border-[#D9531E] hover:text-[#D9531E]"
          >
            唔明幅圖？詢問導師 ↗
          </button>
        )}
      </div>
    </div>
  );
};

export default MCQDiagram;
