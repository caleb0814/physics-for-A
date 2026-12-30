import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Activity,
  Droplets,
  Thermometer,
  Sliders,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { LabProps, AskContext } from '../../types/physics';

const G = 9.81;

// ==================== TAB 1 DATA: MATERIALS ====================
type MaterialKey = 'steel' | 'glass' | 'copper' | 'rubber';

interface CurvePt {
  strain: number;
  stress: number; // MPa
}

interface MaterialSpec {
  key: MaterialKey;
  nameZh: string;
  nameEn: string;
  category: string;
  youngModulusGPa: number;
  maxStrain: number;
  maxStressMPa: number;
  limitProp: CurvePt;
  elasticLimit: CurvePt;
  yieldPoint?: CurvePt;
  uts: CurvePt;
  fracture: CurvePt;
  loadingPoints: CurvePt[];
  unloadingPoints?: CurvePt[];
  description: string;
}

const MATERIALS: Record<MaterialKey, MaterialSpec> = {
  steel: {
    key: 'steel',
    nameZh: '低碳鋼',
    nameEn: 'Mild Steel',
    category: '延展性金屬 Ductile',
    youngModulusGPa: 210,
    maxStrain: 0.24,
    maxStressMPa: 480,
    limitProp: { strain: 0.0012, stress: 252 },
    elasticLimit: { strain: 0.0016, stress: 270 },
    yieldPoint: { strain: 0.014, stress: 255 },
    uts: { strain: 0.14, stress: 420 },
    fracture: { strain: 0.22, stress: 350 },
    loadingPoints: [
      { strain: 0.0, stress: 0 },
      { strain: 0.025, stress: 250 }, // P: visual linear elastic slope
      { strain: 0.032, stress: 272 }, // E: elastic limit
      { strain: 0.042, stress: 252 }, // Y: yield dip
      { strain: 0.058, stress: 268 },
      { strain: 0.095, stress: 375 },
      { strain: 0.14, stress: 420 }, // UTS
      { strain: 0.185, stress: 398 },
      { strain: 0.22, stress: 350 }, // Fracture
    ],
    description: '高楊氏模量 (210 GPa)，具有明顯屈服點 (Yield Point) 與大段塑性變形。',
  },
  glass: {
    key: 'glass',
    nameZh: '玻璃',
    nameEn: 'Glass',
    category: '脆性材料 Brittle',
    youngModulusGPa: 70,
    maxStrain: 0.015,
    maxStressMPa: 100,
    limitProp: { strain: 0.01, stress: 72 },
    elasticLimit: { strain: 0.0105, stress: 75 },
    uts: { strain: 0.0108, stress: 77 },
    fracture: { strain: 0.0108, stress: 77 },
    loadingPoints: [
      { strain: 0.0, stress: 0 },
      { strain: 0.0035, stress: 25.2 },
      { strain: 0.007, stress: 50.4 },
      { strain: 0.01, stress: 72 },
      { strain: 0.0108, stress: 77 },
    ],
    description: '幾乎完全遵守胡克定律直至突然脆性斷裂，沒有塑性變形區。',
  },
  copper: {
    key: 'copper',
    nameZh: '銅',
    nameEn: 'Copper',
    category: '極高延展性 Very Ductile',
    youngModulusGPa: 120,
    maxStrain: 0.38,
    maxStressMPa: 260,
    limitProp: { strain: 0.02, stress: 80 },
    elasticLimit: { strain: 0.032, stress: 105 },
    uts: { strain: 0.24, stress: 220 },
    fracture: { strain: 0.35, stress: 175 },
    loadingPoints: [
      { strain: 0.0, stress: 0 },
      { strain: 0.02, stress: 80 },
      { strain: 0.032, stress: 105 },
      { strain: 0.07, stress: 152 },
      { strain: 0.13, stress: 192 },
      { strain: 0.2, stress: 215 },
      { strain: 0.24, stress: 220 },
      { strain: 0.3, stress: 205 },
      { strain: 0.35, stress: 175 },
    ],
    description: '易拉伸成細絲，無尖銳屈服下降，平滑進入極大塑性變形區。',
  },
  rubber: {
    key: 'rubber',
    nameZh: '橡膠',
    nameEn: 'Rubber',
    category: '高分子聚合物 Polymeric',
    youngModulusGPa: 0.05,
    maxStrain: 3.2,
    maxStressMPa: 22,
    limitProp: { strain: 0.25, stress: 2.2 },
    elasticLimit: { strain: 2.8, stress: 18 },
    uts: { strain: 3.0, stress: 20 },
    fracture: { strain: 3.0, stress: 20 },
    loadingPoints: [
      { strain: 0.0, stress: 0 },
      { strain: 0.4, stress: 3.2 },
      { strain: 0.9, stress: 5.5 },
      { strain: 1.5, stress: 7.6 },
      { strain: 2.1, stress: 10.6 },
      { strain: 2.6, stress: 14.8 },
      { strain: 3.0, stress: 20.0 },
    ],
    unloadingPoints: [
      { strain: 3.0, stress: 20.0 },
      { strain: 2.5, stress: 11.2 },
      { strain: 1.9, stress: 6.4 },
      { strain: 1.3, stress: 4.1 },
      { strain: 0.7, stress: 2.3 },
      { strain: 0.25, stress: 0.9 },
      { strain: 0.0, stress: 0.0 },
    ],
    description: '非線性彈性變形高達 300%，加載與卸載路徑不同形成滯後環 (Hysteresis Loop)，面積代表每單位體積散失的熱能！',
  },
};

function interpolatePolyline(points: CurvePt[], progress01: number): CurvePt {
  if (points.length === 0) return { strain: 0, stress: 0 };
  if (progress01 <= 0) return points[0];
  if (progress01 >= 1) return points[points.length - 1];

  const scaled = progress01 * (points.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = points[idx];
  const b = points[Math.min(idx + 1, points.length - 1)];
  return {
    strain: a.strain + frac * (b.strain - a.strain),
    stress: a.stress + frac * (b.stress - a.stress),
  };
}

// ==================== TAB 2 DATA: STOKES' LAW FLUIDS & SPHERES ====================
type FluidKey = 'glycerol' | 'oil' | 'water';
type SphereKey = 'steel' | 'glass' | 'aluminium';

interface FluidSpec {
  key: FluidKey;
  nameZh: string;
  nameEn: string;
  density: number; // kg/m^3
  eta20: number; // Pa s at 20 C
  tempDecayB: number; // exponential viscosity sensitivity per C
  color: string;
}

const FLUIDS: Record<FluidKey, FluidSpec> = {
  glycerol: {
    key: 'glycerol',
    nameZh: '甘油',
    nameEn: 'Glycerol',
    density: 1260,
    eta20: 1.41,
    tempDecayB: 0.072,
    color: '#1E3A5F',
  },
  oil: {
    key: 'oil',
    nameZh: '機油',
    nameEn: 'Motor Oil',
    density: 880,
    eta20: 0.25,
    tempDecayB: 0.052,
    color: '#9A7228',
  },
  water: {
    key: 'water',
    nameZh: '水',
    nameEn: 'Water',
    density: 1000,
    eta20: 0.001,
    tempDecayB: 0.022,
    color: '#3B6E8C',
  },
};

const SPHERES: Record<SphereKey, { key: SphereKey; nameZh: string; nameEn: string; density: number; fill: string }> = {
  steel: { key: 'steel', nameZh: '鋼球', nameEn: 'Steel', density: 7850, fill: '#4A4641' },
  glass: { key: 'glass', nameZh: '玻璃球', nameEn: 'Glass', density: 2500, fill: '#C5D3DB' },
  aluminium: { key: 'aluminium', nameZh: '鋁球', nameEn: 'Aluminium', density: 2700, fill: '#A89C84' },
};

export const MaterialsFluidsLab: React.FC<LabProps> = ({ onAsk }) => {
  const [activeTab, setActiveTab] = useState<'stress-strain' | 'stokes'>('stress-strain');

  // ==================== TAB 1 STATE ====================
  const [matKey, setMatKey] = useState<MaterialKey>('steel');
  const [wireLength, setWireLength] = useState<number>(1.5); // m
  const [wireDiamMm, setWireDiamMm] = useState<number>(1.0); // mm
  const [loadProgress, setLoadProgress] = useState<number>(28); // 0..100 %
  const [rubberUnloading, setRubberUnloading] = useState<boolean>(false);

  const mat = MATERIALS[matKey];
  const areaMm2 = (Math.PI * wireDiamMm * wireDiamMm) / 4;
  const areaM2 = areaMm2 * 1e-6;

  const activeCurve = matKey === 'rubber' && rubberUnloading && mat.unloadingPoints ? mat.unloadingPoints : mat.loadingPoints;
  const currentPt = interpolatePolyline(activeCurve, loadProgress / 100);
  const currentStressMPa = currentPt.stress;
  const currentStrain = currentPt.strain;
  const currentForceN = currentStressMPa * 1e6 * areaM2;
  const extensionMm = currentStrain * wireLength * 1000;
  // Energy density in elastic triangle (MJ/m^3 -> kJ/m^3)
  const elasticEnergyDensityMJ = 0.5 * currentStressMPa * currentStrain; // MJ/m^3
  const totalElasticEnergyJ = 0.5 * currentForceN * (extensionMm / 1000);
  const isFractured = loadProgress >= 99 && !(matKey === 'rubber' && rubberUnloading);

  const buildMaterialContext = () =>
    `[Live Stress-Strain Lab] Material = ${mat.nameEn} (${mat.category}, E = ${mat.youngModulusGPa} GPa) | Wire L = ${wireLength.toFixed(
      2
    )} m, d = ${wireDiamMm.toFixed(2)} mm → Area A = πd²/4 = ${areaMm2.toFixed(3)} mm² (${areaM2.toExponential(
      2
    )} m²) | Load Progress = ${loadProgress}%${matKey === 'rubber' ? (rubberUnloading ? ' (Unloading)' : ' (Loading)') : ''} → Force F = ${currentForceN.toFixed(
      1
    )} N, Stress σ = ${currentStressMPa.toFixed(1)} MPa, Strain ε = ${currentStrain.toFixed(
      4
    )}, Extension Δx = ${extensionMm.toFixed(2)} mm, ½σε = ${(elasticEnergyDensityMJ * 1000).toFixed(1)} kJ/m³`;

  const askMaterial = (id: string, title: string, snippet: string, conceptKey = 'young-modulus') => {
    const payload: AskContext = {
      id: `mat-${id}`,
      topicId: 'materials',
      title,
      snippet,
      sourceType: 'simulation',
      extraContext: buildMaterialContext(),
      conceptKey,
    };
    onAsk(payload);
  };

  // Stress-Strain SVG geometry
  const ssW = 430;
  const ssH = 290;
  const ssPadL = 52;
  const ssPadR = 24;
  const ssPadT = 26;
  const ssPadB = 38;
  const ssPlotW = ssW - ssPadL - ssPadR;
  const ssPlotH = ssH - ssPadT - ssPadB;

  const ssToX = (strain: number) => ssPadL + (strain / mat.maxStrain) * ssPlotW;
  const ssToY = (stress: number) => ssH - ssPadB - (stress / mat.maxStressMPa) * ssPlotH;

  const loadingPathD = mat.loadingPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${ssToX(p.strain).toFixed(1)} ${ssToY(p.stress).toFixed(1)}`)
    .join(' ');

  const unloadingPathD = mat.unloadingPoints
    ? mat.unloadingPoints
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${ssToX(p.strain).toFixed(1)} ${ssToY(p.stress).toFixed(1)}`)
        .join(' ')
    : '';

  const hysteresisFillD =
    matKey === 'rubber' && mat.unloadingPoints
      ? `${loadingPathD} ${mat.unloadingPoints
          .map((p) => `L ${ssToX(p.strain).toFixed(1)} ${ssToY(p.stress).toFixed(1)}`)
          .join(' ')} Z`
      : '';

  // Elastic strain energy triangle vertices (capped at limit of proportionality for metals/glass)
  const propPt = mat.loadingPoints[1] ?? mat.limitProp;
  const triStrain = Math.min(currentStrain, propPt.strain);
  const triStress =
    propPt.strain > 0 ? Math.min(currentStressMPa, (triStrain / propPt.strain) * propPt.stress) : 0;

  // ==================== TAB 2 STATE: STOKES' LAW ====================
  const [fluidKey, setFluidKey] = useState<FluidKey>('glycerol');
  const [sphereKey, setSphereKey] = useState<SphereKey>('steel');
  const [tempC, setTempC] = useState<number>(20);
  const [radiusMm, setRadiusMm] = useState<number>(2.5);
  const [stokesTime, setStokesTime] = useState<number>(0);
  const [isDropping, setIsDropping] = useState<boolean>(false);

  const stokesRafRef = useRef<number | null>(null);
  const stokesLastTsRef = useRef<number | null>(null);

  const fluid = FLUIDS[fluidKey];
  const sphere = SPHERES[sphereKey];

  // Dynamic temperature-dependent viscosity
  const eta = fluid.eta20 * Math.exp(-fluid.tempDecayB * (tempC - 20));
  const rM = radiusMm * 1e-3;
  const volume = (4 / 3) * Math.PI * rM * rM * rM;
  const sphereMass = sphere.density * volume;
  const weightN = sphereMass * G;
  const upthrustN = fluid.density * volume * G;
  const netGravityN = Math.max(0, weightN - upthrustN);

  const vt = (2 * rM * rM * Math.max(0, sphere.density - fluid.density) * G) / (9 * eta);
  const tau = sphereMass / (6 * Math.PI * eta * rM);
  const totalSimTime = Math.max(0.002, 5 * tau);
  const clampedStokesT = Math.min(stokesTime, totalSimTime);

  const expFactor = Math.exp(-clampedStokesT / tau);
  const instV = vt * (1 - expFactor);
  const dragN = 6 * Math.PI * eta * rM * instV;
  const netForceN = Math.max(0, weightN - upthrustN - dragN);
  const instAccel = sphereMass > 0 ? netForceN / sphereMass : 0;
  const initAccel = sphereMass > 0 ? netGravityN / sphereMass : 0;

  // Distance fallen normalized over 5*tau window
  const fallDistAt = (t: number) => vt * (t - tau * (1 - Math.exp(-t / tau)));
  const maxFallDist = Math.max(1e-6, fallDistAt(totalSimTime));
  const currentFallFrac = Math.min(1, fallDistAt(clampedStokesT) / maxFallDist);

  // Reynolds number check for WPH11 Stokes' Law validity (laminar flow requires small Re)
  const reynolds = (2 * fluid.density * vt * rM) / eta;
  const isLaminar = reynolds < 2.0;

  // Playback loop (plays full 0 -> 5*tau in ~4.5 real seconds so fast/slow fluids are both inspectable!)
  useEffect(() => {
    if (!isDropping) {
      if (stokesRafRef.current !== null) cancelAnimationFrame(stokesRafRef.current);
      stokesLastTsRef.current = null;
      return;
    }

    const playbackDurationSec = 4.5;
    const step = (ts: number) => {
      if (stokesLastTsRef.current === null) stokesLastTsRef.current = ts;
      const realDt = Math.min((ts - stokesLastTsRef.current) / 1000, 0.05);
      stokesLastTsRef.current = ts;

      setStokesTime((prev) => {
        const next = prev + (realDt / playbackDurationSec) * totalSimTime;
        if (next >= totalSimTime) {
          setIsDropping(false);
          return totalSimTime;
        }
        return next;
      });
      stokesRafRef.current = requestAnimationFrame(step);
    };

    stokesRafRef.current = requestAnimationFrame(step);
    return () => {
      if (stokesRafRef.current !== null) cancelAnimationFrame(stokesRafRef.current);
    };
  }, [isDropping, totalSimTime]);

  useEffect(() => {
    setStokesTime((prev) => Math.min(prev, totalSimTime));
  }, [totalSimTime]);

  const buildStokesContext = () =>
    `[Live Stokes' Law Lab] Fluid = ${fluid.nameEn} (ρ_f = ${fluid.density} kg/m³) at T = ${tempC}°C → viscosity η = ${
      eta >= 0.01 ? eta.toFixed(3) : eta.toExponential(2)
    } Pa s | Sphere = ${sphere.nameEn} (ρ_s = ${sphere.density} kg/m³), radius r = ${radiusMm.toFixed(
      1
    )} mm | W = ${(weightN * 1000).toFixed(2)} mN, U = ${(upthrustN * 1000).toFixed(2)} mN, Drag F_d = ${(
      dragN * 1000
    ).toFixed(2)} mN, F_net = ${(netForceN * 1000).toFixed(2)} mN | v(t) = ${instV.toFixed(
      3
    )} m/s, Terminal Velocity v_t = ${vt.toFixed(3)} m/s, a(t) = ${instAccel.toFixed(2)} m/s² | Re = ${reynolds.toFixed(
      2
    )} (${isLaminar ? 'Laminar — Stokes valid' : 'High Re — turbulent warning'})`;

  const askStokes = (id: string, title: string, snippet: string, conceptKey = 'stokes-law') => {
    const payload: AskContext = {
      id: `stokes-${id}`,
      topicId: 'materials',
      title,
      snippet,
      sourceType: 'simulation',
      extraContext: buildStokesContext(),
      conceptKey,
    };
    onAsk(payload);
  };

  // Stokes v-t curve points
  const vtPoints = useMemo(() => {
    const pts: { t: number; v: number }[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = (totalSimTime * i) / 80;
      pts.push({ t, v: vt * (1 - Math.exp(-t / tau)) });
    }
    return pts;
  }, [totalSimTime, vt, tau]);

  const vtW = 360;
  const vtH = 265;
  const vtPadL = 52;
  const vtPadR = 20;
  const vtPadT = 28;
  const vtPadB = 34;
  const vtPlotW = vtW - vtPadL - vtPadR;
  const vtPlotH = vtH - vtPadT - vtPadB;
  const vtMaxY = Math.max(1e-4, vt * 1.18);

  const vtToX = (t: number) => vtPadL + (t / totalSimTime) * vtPlotW;
  const vtToY = (v: number) => vtH - vtPadB - (v / vtMaxY) * vtPlotH;

  const vtPathD = vtPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${vtToX(p.t).toFixed(1)} ${vtToY(p.v).toFixed(1)}`)
    .join(' ');

  // Force arrow scaling in measuring cylinder
  const maxArrowPx = 76;
  const cylWLen = maxArrowPx;
  const cylULen = weightN > 0 ? (upthrustN / weightN) * maxArrowPx : 0;
  const cylFdLen = weightN > 0 ? (dragN / weightN) * maxArrowPx : 0;
  const ballSvgY = 78 + currentFallFrac * 175;
  const ballSvgR = 8 + radiusMm * 2.1;

  const fmtMilliN = (n: number) => (n >= 0.1 ? `${n.toFixed(3)} N` : `${(n * 1000).toFixed(2)} mN`);

  return (
    <div className="space-y-4 text-[#1C1917]">
      {/* Header + Segmented Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5DEC9] bg-white px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Activity className="h-5 w-5 text-[#D9531E]" strokeWidth={1.6} />
            <h2 className="font-editorial text-xl font-semibold tracking-tight text-[#1C1917]">
              材料力學與流體實驗室 Materials &amp; Fluids Lab
            </h2>
            <span className="rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C857B]">
              WPH11 · Materials
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6359]">
            探索應力–應變曲線、楊氏模量與斯托克斯定律終端速度；點擊任何圖表特徵或公式即可向 AI 提問。
          </p>
        </div>

        <div className="inline-flex rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('stress-strain')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'stress-strain'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.7} />
            應力應變與楊氏模量
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stokes')}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'stokes'
                ? 'bg-[#1C1917] text-[#FAF8F4]'
                : 'text-[#6B6359] hover:text-[#1C1917]'
            }`}
          >
            <Droplets className="h-3.5 w-3.5" strokeWidth={1.7} />
            斯托克斯定律 (必考)
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: STRESS-STRAIN & YOUNG MODULUS ==================== */}
      {activeTab === 'stress-strain' ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left: Wire Gauge + Stress-Strain Graph */}
          <div className="space-y-4 xl:col-span-8">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Stretching Wire Gauge SVG */}
              <div className="rounded-sm border border-[#E5DEC9] bg-white p-3.5 md:col-span-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C857B]">拉伸金屬絲 · Wire</span>
                  <span className="font-mono text-[10px] font-semibold text-[#2D5A43]">Δx = {extensionMm.toFixed(1)}mm</span>
                </div>
                <svg viewBox="0 0 180 290" className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]">
                  {/* Top clamp */}
                  <rect x="30" y="10" width="120" height="14" rx="1" fill="#F3EFE7" stroke="#1C1917" strokeWidth="1.4" />
                  <rect x="78" y="24" width="24" height="10" fill="#D6CEBC" stroke="#8C857B" strokeWidth="1" />

                  {/* Ruler / Vernier Scale */}
                  <line x1="138" y1="34" x2="138" y2="220" stroke="#A89C84" strokeWidth="1.4" />
                  {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                    <line key={idx} x1="133" y1={44 + idx * 28} x2="142" y2={44 + idx * 28} stroke="#8C857B" strokeWidth="1" />
                  ))}

                  {/* Wire (stretches visually with loadProgress; snaps on fracture!) */}
                  {(() => {
                    const baseWireLen = 110;
                    const stretchPx = Math.min(68, (loadProgress / 100) * (matKey === 'glass' ? 14 : 64));
                    const wireW = Math.max(2, wireDiamMm * 3.8);
                    const endY = 34 + baseWireLen + stretchPx;

                    return (
                      <>
                        {isFractured ? (
                          <g
                            data-askable="true"
                            className="cursor-pointer"
                            onClick={() =>
                              askMaterial(
                                'wire-fracture',
                                '斷裂點 Fracture Point',
                                `${mat.nameZh}在應力 ${mat.fracture.stress} MPa 時斷裂！${
                                  matKey === 'glass' ? '脆性材料無頸縮即突然斷裂。' : '延展性材料先出現頸縮 (Necking) 才斷裂。'
                                }`
                              )
                            }
                          >
                            <line x1="90" y1="34" x2="90" y2={endY - 26} stroke="#9B2C2C" strokeWidth={wireW} />
                            <line x1="90" y1={endY - 12} x2="90" y2={endY} stroke="#9B2C2C" strokeWidth={wireW} />
                            <text x="90" y={endY - 15} textAnchor="middle" fill="#9B2C2C" fontSize="10" fontWeight="700">
                              SNAP! 斷裂
                            </text>
                          </g>
                        ) : (
                          <line
                            x1="90"
                            y1="34"
                            x2="90"
                            y2={endY}
                            stroke={matKey === 'rubber' ? '#9B2C2C' : matKey === 'copper' ? '#D9531E' : '#1E3A5F'}
                            strokeWidth={wireW}
                            data-askable="true"
                            className="cursor-pointer"
                            onClick={() =>
                              askMaterial(
                                'wire-geom',
                                '導線截面積 A = πd²/4 與伸長量 Δx',
                                `直徑 d = ${wireDiamMm.toFixed(2)} mm → A = ${areaMm2.toFixed(
                                  3
                                )} mm²。若直徑加倍 (2d)，面積變 4 倍，相同拉力下應力 σ 降為 ¼！`
                              )
                            }
                          />
                        )}

                        {/* Vernier Pointer */}
                        <polygon points={`94,${endY} 134,${endY - 4} 134,${endY + 4}`} fill="#2D5A43" />
                        <text x="145" y={endY + 3} fill="#2D5A43" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                          +{extensionMm.toFixed(1)}
                        </text>

                        {/* Hanging Load Weight */}
                        <g
                          data-askable="true"
                          className="cursor-pointer"
                          onClick={() =>
                            askMaterial(
                              'wire-load',
                              '施加拉力 Applied Load F',
                              `目前拉力 F = σA = ${currentForceN.toFixed(1)} N。`
                            )
                          }
                        >
                          <rect
                            x="66"
                            y={endY + (isFractured ? 10 : 0)}
                            width="48"
                            height="30"
                            rx="2"
                            fill="#FAF8F4"
                            stroke="#1C1917"
                            strokeWidth="1.6"
                          />
                          <text
                            x="90"
                            y={endY + (isFractured ? 28 : 18)}
                            textAnchor="middle"
                            fill="#1C1917"
                            fontSize="10"
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            {currentForceN >= 1000
                              ? `${(currentForceN / 1000).toFixed(2)}kN`
                              : `${currentForceN.toFixed(0)}N`}
                          </text>
                        </g>
                      </>
                    );
                  })()}
                </svg>
              </div>

              {/* Interactive Stress-Strain Graph */}
              <div className="rounded-sm border border-[#E5DEC9] bg-white p-3.5 md:col-span-8">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C857B]">
                    應力–應變圖 Stress (σ) vs Strain (ε) · {mat.nameZh} {mat.nameEn}
                  </span>
                  {matKey === 'rubber' && (
                    <div className="inline-flex rounded-sm border border-[#E5DEC9] bg-[#F3EFE7] p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setRubberUnloading(false)}
                        className={`rounded-sm px-2 py-0.5 font-medium transition ${
                          !rubberUnloading ? 'bg-[#1C1917] text-[#FAF8F4]' : 'text-[#6B6359] hover:text-[#1C1917]'
                        }`}
                      >
                        加載 Loading
                      </button>
                      <button
                        type="button"
                        onClick={() => setRubberUnloading(true)}
                        className={`rounded-sm px-2 py-0.5 font-medium transition ${
                          rubberUnloading ? 'bg-[#9B2C2C] text-[#FAF8F4]' : 'text-[#6B6359] hover:text-[#1C1917]'
                        }`}
                      >
                        卸載 Unloading
                      </button>
                    </div>
                  )}
                </div>

                <svg viewBox={`0 0 ${ssW} ${ssH}`} className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]">
                  {/* Grid & Axes */}
                  {[0.25, 0.5, 0.75, 1].map((f) => (
                    <g key={f}>
                      <line
                        x1={ssPadL}
                        y1={ssToY(mat.maxStressMPa * f)}
                        x2={ssW - ssPadR}
                        y2={ssToY(mat.maxStressMPa * f)}
                        stroke="#EDE7DA"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={ssPadL - 6}
                        y={ssToY(mat.maxStressMPa * f) + 3}
                        textAnchor="end"
                        fill="#8C857B"
                        fontSize="9.5"
                        fontFamily="monospace"
                      >
                        {(mat.maxStressMPa * f).toFixed(0)}
                      </text>
                    </g>
                  ))}
                  <line x1={ssPadL} y1={ssPadT} x2={ssPadL} y2={ssH - ssPadB} stroke="#1C1917" strokeWidth="1.4" />
                  <line x1={ssPadL} y1={ssH - ssPadB} x2={ssW - ssPadR} y2={ssH - ssPadB} stroke="#1C1917" strokeWidth="1.4" />

                  <text x={ssPadL - 36} y={ssPadT - 8} fill="#6B6359" fontSize="10" fontWeight="600">
                    σ (MPa)
                  </text>
                  <text x={ssW - ssPadR} y={ssH - 10} textAnchor="end" fill="#6B6359" fontSize="10" fontWeight="600">
                    Strain ε (無單位)
                  </text>

                  {/* Shaded Elastic Strain Energy Triangle (non-rubber) */}
                  {matKey !== 'rubber' && triStrain > 0 && (
                    <polygon
                      points={`${ssToX(0)},${ssToY(0)} ${ssToX(triStrain)},${ssToY(triStress)} ${ssToX(triStrain)},${ssToY(0)}`}
                      fill="#2D5A43"
                      opacity="0.16"
                      data-askable="true"
                      className="cursor-pointer transition hover:opacity-25"
                      onClick={() =>
                        askMaterial(
                          'strain-energy-area',
                          '彈性應變能密度 Area = ½σε',
                          `應力–應變圖的線性區下面積 = ½σε，代表每單位體積儲存的彈性勢能 (Energy per unit volume, J m⁻³)！乘以體積 AL 即得總彈性能 ½FΔx。`,
                          'strain-energy'
                        )
                      }
                    />
                  )}

                  {/* Hysteresis Loop Fill for Rubber */}
                  {matKey === 'rubber' && hysteresisFillD && (
                    <path
                      d={hysteresisFillD}
                      fill="#9B2C2C"
                      opacity="0.15"
                      data-askable="true"
                      className="cursor-pointer transition hover:opacity-25"
                      onClick={() =>
                        askMaterial(
                          'hysteresis-loop',
                          '橡膠滯後環 Hysteresis Loop',
                          `加載與卸載曲線圍成的封閉面積代表每單位體積在一個拉伸–回彈循環中散失為熱能 (Thermal Energy) 的能量！所以反覆拉橡皮筋會變熱。`,
                          'hysteresis'
                        )
                      }
                    />
                  )}

                  {/* Loading Curve */}
                  <path d={loadingPathD} fill="none" stroke="#1E3A5F" strokeWidth="2.5" />

                  {/* Unloading Curve (Rubber) */}
                  {unloadingPathD && (
                    <path d={unloadingPathD} fill="none" stroke="#9B2C2C" strokeWidth="2.2" strokeDasharray="5 3" />
                  )}

                  {/* Young Modulus Gradient Highlight */}
                  {matKey !== 'rubber' && (
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        askMaterial(
                          'young-gradient',
                          '斜率 = 楊氏模量 Young Modulus E',
                          `線性比例區的斜率 Gradient = σ / ε = E = ${mat.youngModulusGPa} GPa。斜率越陡代表材料越剛硬 (Stiffer)！注意：E 是材料固有屬性，與長度 L 或直徑 d 無關。`
                        )
                      }
                    >
                      <line
                        x1={ssToX(0)}
                        y1={ssToY(0)}
                        x2={ssToX(propPt.strain)}
                        y2={ssToY(propPt.stress)}
                        stroke="#2D5A43"
                        strokeWidth="3.2"
                        opacity="0.9"
                      />
                      <text
                        x={ssToX(propPt.strain) + 8}
                        y={ssToY(propPt.stress * 0.55)}
                        fill="#2D5A43"
                        fontSize="10"
                        fontWeight="700"
                      >
                        斜率 = E ({mat.youngModulusGPa} GPa)
                      </text>
                    </g>
                  )}

                  {/* Milestone Dots on Graph */}
                  {matKey !== 'rubber' && (
                    <>
                      {/* P - Limit of Proportionality */}
                      <circle
                        cx={ssToX(propPt.strain)}
                        cy={ssToY(propPt.stress)}
                        r="4"
                        fill="#2D5A43"
                        data-askable="true"
                        className="cursor-pointer"
                        onClick={() =>
                          askMaterial(
                            'ms-prop',
                            '比例極限 Limit of Proportionality (P)',
                            '在此點之前，應力與應變成正比（直線），完全遵守胡克定律 (Hooke’s Law)。'
                          )
                        }
                      />
                      {/* UTS */}
                      <circle
                        cx={ssToX(mat.uts.strain)}
                        cy={ssToY(mat.uts.stress)}
                        r="4.5"
                        fill="#9A7228"
                        data-askable="true"
                        className="cursor-pointer"
                        onClick={() =>
                          askMaterial(
                            'ms-uts',
                            '極限抗拉強度 UTS (Ultimate Tensile Stress)',
                            `${mat.nameZh} 的 UTS = ${mat.uts.stress} MPa，是材料在發生頸縮或斷裂前能承受的最大應力！`
                          )
                        }
                      />
                      <text
                        x={ssToX(mat.uts.strain)}
                        y={ssToY(mat.uts.stress) - 8}
                        textAnchor="middle"
                        fill="#9A7228"
                        fontSize="9.5"
                        fontWeight="700"
                      >
                        UTS
                      </text>
                    </>
                  )}

                  {/* Current State Crosshair + Hermes Orange Moving Dot */}
                  <line
                    x1={ssPadL}
                    y1={ssToY(currentStressMPa)}
                    x2={ssToX(currentStrain)}
                    y2={ssToY(currentStressMPa)}
                    stroke="#D9531E"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={ssToX(currentStrain)}
                    y1={ssToY(currentStressMPa)}
                    x2={ssToX(currentStrain)}
                    y2={ssH - ssPadB}
                    stroke="#D9531E"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={ssToX(currentStrain)}
                    cy={ssToY(currentStressMPa)}
                    r="5.5"
                    fill="#D9531E"
                    stroke="#FCFBF8"
                    strokeWidth="2"
                  />
                </svg>

                {/* Clickable Milestone Tags */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    {
                      id: 'tag-p',
                      label: '比例極限 Limit of Proportionality',
                      snippet: '直線段終點，σ ∝ ε（胡克定律成立範圍）。',
                    },
                    {
                      id: 'tag-e',
                      label: '彈性極限 Elastic Limit',
                      snippet: '卸去外力後仍能完全恢復原長的最大應力點；超過此點會產生永久塑性變形 (Plastic Deformation)。',
                    },
                    ...(matKey === 'steel'
                      ? [
                          {
                            id: 'tag-y',
                            label: '屈服點 Yield Point',
                            snippet: '低碳鋼特有現象：應力幾乎不增加甚至略降，但應變急劇增大，位錯開始大規模滑移。',
                          },
                        ]
                      : []),
                    {
                      id: 'tag-uts',
                      label: `UTS (${mat.uts.stress} MPa)`,
                      snippet: '材料承受的最大工程應力，代表材料強度 (Strength)。',
                    },
                    {
                      id: 'tag-frac',
                      label: '斷裂點 Fracture',
                      snippet: `${mat.nameZh}於 ε = ${mat.fracture.strain} 斷裂。脆性材料（玻璃）幾乎無塑性區即斷裂。`,
                    },
                    {
                      id: 'tag-grad',
                      label: `斜率 = 楊氏模量 E (${mat.youngModulusGPa} GPa)`,
                      snippet: 'E = σ / ε = FL / (AΔx)，衡量材料剛度 (Stiffness)。',
                    },
                  ].map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      data-askable="true"
                      onClick={() => askMaterial(tag.id, tag.label, tag.snippet)}
                      className="group inline-flex items-center gap-1.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1 text-[11px] text-[#1C1917] transition hover:border-[#D9531E] hover:bg-[#FBF4EE]"
                    >
                      {tag.label}
                      <span className="text-[10px] text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Clickable Metric Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMaterial(
                    'metric-area',
                    '截面積 Cross-sectional Area A = πd²/4',
                    `d = ${wireDiamMm.toFixed(2)} mm → A = ${areaMm2.toFixed(
                      3
                    )} mm²。重要考點：直徑 d 加倍，截面積 A 變 4 倍（平方關係）！`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>截面積 A = πd²/4</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#1C1917]">
                  {areaMm2.toFixed(2)} <span className="text-[11px] font-normal text-[#8C857B]">mm²</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMaterial(
                    'metric-stress',
                    '應力 Tensile Stress σ = F / A',
                    `σ = ${currentForceN.toFixed(1)} N / ${areaM2.toExponential(2)} m² = ${currentStressMPa.toFixed(1)} MPa。`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>應力 σ = F/A</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#1E3A5F]">
                  {currentStressMPa.toFixed(1)} <span className="text-[11px] font-normal text-[#8C857B]">MPa</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMaterial(
                    'metric-strain',
                    '應變 Tensile Strain ε = Δx / L',
                    `ε = ${extensionMm.toFixed(2)} mm / ${(wireLength * 1000).toFixed(0)} mm = ${currentStrain.toFixed(
                      4
                    )}（無單位比率）。`
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>應變 ε = Δx/L</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#9A7228]">
                  {(currentStrain * 100).toFixed(2)}
                  <span className="text-[11px] font-normal text-[#8C857B]">%</span>
                </div>
              </button>

              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askMaterial(
                    'metric-energy',
                    '彈性應變能 Elastic Strain Energy',
                    `總彈性能 ½FΔx = ${totalElasticEnergyJ.toFixed(2)} J；單位體積能量 ½σε = ${(
                      elasticEnergyDensityMJ * 1000
                    ).toFixed(1)} kJ/m³。`,
                    'strain-energy'
                  )
                }
                className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                  <span>彈性能 ½FΔx</span>
                  <span className="transition group-hover:text-[#D9531E]">↗</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#2D5A43]">
                  {totalElasticEnergyJ.toFixed(2)} <span className="text-[11px] font-normal text-[#8C857B]">J</span>
                </div>
              </button>
            </div>
          </div>

          {/* Right: Material Presets & Wire Controls */}
          <div className="space-y-3.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-4 xl:col-span-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
              <Sliders className="h-3.5 w-3.5 text-[#D9531E]" />
              材料與金屬絲設定
            </div>

            {/* Material Presets */}
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(MATERIALS) as MaterialKey[]).map((key) => {
                const item = MATERIALS[key];
                const active = matKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setMatKey(key);
                      setRubberUnloading(false);
                      setLoadProgress(25);
                    }}
                    className={`rounded-sm border p-2.5 text-left transition ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                        : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{item.nameZh}</div>
                    <div className={`text-[10px] ${active ? 'text-[#CFC5AE]' : 'text-[#6B6359]'}`}>{item.nameEn}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-sm border border-[#E5DEC9] bg-white p-3 text-[11px] leading-relaxed text-[#6B6359]">
              <span className="font-semibold text-[#1C1917]">{mat.category}：</span>
              {mat.description}
            </div>

            {/* Wire Length L */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">金屬絲原長 Length (L)</span>
                <span className="font-mono font-semibold text-[#1C1917]">{wireLength.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={wireLength}
                onChange={(e) => setWireLength(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Wire Diameter d */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">金屬絲直徑 Diameter (d)</span>
                <span className="font-mono font-semibold text-[#1E3A5F]">
                  {wireDiamMm.toFixed(2)} mm → A={areaMm2.toFixed(2)}mm²
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.1}
                value={wireDiamMm}
                onChange={(e) => setWireDiamMm(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
              <div className="mt-2 flex items-center justify-between text-[10px] text-[#6B6359]">
                <span>提示：直徑 ×2 → 面積 ×4</span>
                <button
                  type="button"
                  onClick={() => setWireDiamMm((d) => (d <= 1.2 ? Number((d * 2).toFixed(1)) : Number((d / 2).toFixed(1))))}
                  className="rounded-sm border border-[#D6CEBC] bg-white px-2.5 py-0.5 font-medium text-[#1C1917] transition hover:border-[#D9531E] hover:text-[#D9531E]"
                >
                  {wireDiamMm <= 1.2 ? '測試直徑 ×2' : '恢復直徑 ÷2'}
                </button>
              </div>
            </div>

            {/* Applied Load Slider */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">加載進度 Applied Load</span>
                <span className="font-mono font-semibold text-[#D9531E]">
                  {loadProgress}% ({currentForceN.toFixed(0)} N)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={loadProgress}
                onChange={(e) => setLoadProgress(parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: STOKES' LAW & TERMINAL VELOCITY ==================== */
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left: Cylinder + Live v-t Graph */}
          <div className="space-y-4 xl:col-span-8">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Animated Measuring Cylinder */}
              <div className="rounded-sm border border-[#E5DEC9] bg-white p-3.5 md:col-span-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C857B]">量筒落球實驗 · Cylinder</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (clampedStokesT >= totalSimTime * 0.98) {
                          setStokesTime(0);
                          setIsDropping(true);
                        } else {
                          setIsDropping((v) => !v);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-sm bg-[#1C1917] px-2.5 py-1 text-[11px] font-medium text-[#FAF8F4] transition hover:bg-[#D9531E]"
                    >
                      {isDropping ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      {isDropping ? '暫停' : '下落'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropping(false);
                        setStokesTime(0);
                      }}
                      className="rounded-sm border border-[#D6CEBC] bg-white p-1 text-[#1C1917] transition hover:border-[#1C1917]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <svg viewBox="0 0 240 310" className="h-auto w-full select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]">
                  <defs>
                    <marker id="stk-oxblood" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
                      <path d="M0,0 L0,6 L6,3 z" fill="#9B2C2C" />
                    </marker>
                    <marker id="stk-navy" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
                      <path d="M0,0 L0,6 L6,3 z" fill="#1E3A5F" />
                    </marker>
                    <marker id="stk-brass" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
                      <path d="M0,0 L0,6 L6,3 z" fill="#9A7228" />
                    </marker>
                  </defs>

                  {/* Fluid Fill */}
                  <rect
                    x="62"
                    y="45"
                    width="116"
                    height="245"
                    rx="2"
                    fill={fluid.color}
                    opacity={fluidKey === 'glycerol' ? 0.13 : fluidKey === 'oil' ? 0.16 : 0.1}
                  />

                  {/* Cylinder Glass Outline */}
                  <path
                    d="M 56 26 L 62 34 L 62 290 L 178 290 L 178 34 L 184 26"
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth="1.8"
                  />
                  {/* Rubber band markers (Core Practical!) */}
                  <line x1="60" y1="150" x2="180" y2="150" stroke="#D9531E" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.8" />
                  <line x1="60" y1="245" x2="180" y2="245" stroke="#D9531E" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.8" />
                  <text x="184" y="153" fill="#D9531E" fontSize="8.5" fontWeight="600">橡皮筋 A</text>
                  <text x="184" y="248" fill="#D9531E" fontSize="8.5" fontWeight="600">橡皮筋 B</text>

                  {/* Fluid Meniscus */}
                  <line x1="62" y1="45" x2="178" y2="45" stroke={fluid.color} strokeWidth="1.8" opacity="0.65" />

                  {/* Falling Sphere */}
                  <circle cx="120" cy={ballSvgY} r={ballSvgR} fill={sphere.fill} stroke="#1C1917" strokeWidth="1.4" />

                  {/* Downward Weight W (Oxblood) */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      askStokes(
                        'arrow-w',
                        '球體重力 Weight W = (4/3)πr³ρ_s g',
                        `W = ${fmtMilliN(weightN)}，下落全程保持不變！`
                      )
                    }
                  >
                    <line
                      x1="120"
                      y1={ballSvgY + ballSvgR}
                      x2="120"
                      y2={Math.min(302, ballSvgY + ballSvgR + cylWLen)}
                      stroke="#9B2C2C"
                      strokeWidth="2.6"
                      markerEnd="url(#stk-oxblood)"
                    />
                    <text
                      x="128"
                      y={Math.min(300, ballSvgY + ballSvgR + cylWLen * 0.65)}
                      fill="#9B2C2C"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      W
                    </text>
                  </g>

                  {/* Upward Upthrust U (Prussian Navy, offset left) */}
                  <g
                    data-askable="true"
                    className="cursor-pointer"
                    onClick={() =>
                      askStokes(
                        'arrow-u',
                        '浮力 Upthrust U = (4/3)πr³ρ_f g',
                        `根據阿基米德原理，浮力等於排開流體的重量 U = ${fmtMilliN(upthrustN)}，下落全程保持不變！`
                      )
                    }
                  >
                    <line
                      x1="111"
                      y1={ballSvgY - ballSvgR}
                      x2="111"
                      y2={Math.max(14, ballSvgY - ballSvgR - Math.max(8, cylULen))}
                      stroke="#1E3A5F"
                      strokeWidth="2.4"
                      markerEnd="url(#stk-navy)"
                    />
                    <text
                      x="98"
                      y={Math.max(22, ballSvgY - ballSvgR - Math.max(10, cylULen))}
                      textAnchor="end"
                      fill="#1E3A5F"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      U
                    </text>
                  </g>

                  {/* Upward Viscous Drag Fd = 6πηrv (Warm Brass, offset right, grows with v!) */}
                  {cylFdLen > 2 && (
                    <g
                      data-askable="true"
                      className="cursor-pointer"
                      onClick={() =>
                        askStokes(
                          'arrow-fd',
                          '黏滯阻力 Viscous Drag F_d = 6πηrv',
                          `目前 F_d = ${fmtMilliN(dragN)}。隨速度 v 增加而線性增大，直至 U + F_d = W 時達到終端速度 v_t！`
                        )
                      }
                    >
                      <line
                        x1="129"
                        y1={ballSvgY - ballSvgR}
                        x2="129"
                        y2={Math.max(14, ballSvgY - ballSvgR - cylFdLen)}
                        stroke="#9A7228"
                        strokeWidth="2.4"
                        markerEnd="url(#stk-brass)"
                      />
                      <text
                        x="138"
                        y={Math.max(22, ballSvgY - ballSvgR - cylFdLen * 0.7)}
                        fill="#9A7228"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        F_d
                      </text>
                    </g>
                  )}
                </svg>
              </div>

              {/* Synchronized Live v-t Graph */}
              <div className="rounded-sm border border-[#E5DEC9] bg-white p-3.5 md:col-span-7">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C857B]">
                    速度–時間圖 v–t Graph（趨向終端速度 vₜ）
                  </span>
                  <button
                    type="button"
                    data-askable="true"
                    onClick={() =>
                      askStokes(
                        'reynolds-check',
                        isLaminar ? '層流 Laminar Flow (Stokes 適用)' : '湍流警告 High Reynolds Number',
                        isLaminar
                          ? `目前雷諾數 Re = ${reynolds.toFixed(2)}，屬於低速層流 (Laminar Flow)，斯托克斯定律 F = 6πηrv 精確成立！`
                          : `目前 Re = ${reynolds.toFixed(1)} 較高（如鋼球落入低黏度水中），流體會產生渦流/湍流 (Turbulent Flow)，WPH11 考試要求指出此時 Stokes' Law 不再準確適用！`
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-medium transition ${
                      isLaminar
                        ? 'border-[#2D5A43] bg-[#F1F6F3] text-[#2D5A43] hover:bg-[#2D5A43] hover:text-[#FAF8F4]'
                        : 'border-[#9B2C2C] bg-[#FBF2F2] text-[#9B2C2C] hover:bg-[#9B2C2C] hover:text-[#FAF8F4]'
                    }`}
                  >
                    {isLaminar ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {isLaminar ? `層流 Re=${reynolds.toFixed(2)}` : `湍流警告 Re=${reynolds.toFixed(0)}`}
                  </button>
                </div>

                <svg
                  viewBox={`0 0 ${vtW} ${vtH}`}
                  data-askable="true"
                  onClick={() =>
                    askStokes(
                      'stokes-vt-graph',
                      '終端速度 v–t 圖形特徵',
                      `起點斜率最大（a₀ = ${initAccel.toFixed(2)} m/s²），隨速度上升阻力 F_d = 6πηrv 增大、淨力減小，所以斜率（加速度 a）逐漸減小至 0，曲線漸近終端速度 v_t = ${vt.toFixed(
                        3
                      )} m/s！`,
                      'vt-graph'
                    )
                  }
                  className="h-auto w-full cursor-pointer select-none rounded-sm border border-[#E5DEC9] bg-[#FCFBF8]"
                >
                  {/* Subtle grid lines */}
                  {[0.25, 0.5, 0.75].map((f) => (
                    <line
                      key={f}
                      x1={vtPadL}
                      y1={vtToY(vt * f)}
                      x2={vtW - vtPadR}
                      y2={vtToY(vt * f)}
                      stroke="#EDE7DA"
                      strokeDasharray="3 3"
                    />
                  ))}

                  {/* Axes */}
                  <line x1={vtPadL} y1={vtPadT} x2={vtPadL} y2={vtH - vtPadB} stroke="#1C1917" strokeWidth="1.4" />
                  <line x1={vtPadL} y1={vtH - vtPadB} x2={vtW - vtPadR} y2={vtH - vtPadB} stroke="#1C1917" strokeWidth="1.4" />

                  {/* Terminal velocity dashed asymptote */}
                  <line
                    x1={vtPadL}
                    y1={vtToY(vt)}
                    x2={vtW - vtPadR}
                    y2={vtToY(vt)}
                    stroke="#2D5A43"
                    strokeWidth="1.4"
                    strokeDasharray="5 4"
                  />
                  <text x={vtW - vtPadR - 4} y={vtToY(vt) - 6} textAnchor="end" fill="#2D5A43" fontSize="10" fontWeight="700" fontFamily="monospace">
                    vₜ = {vt >= 0.01 ? vt.toFixed(3) : vt.toExponential(2)} m/s
                  </text>

                  {/* Exponential approach curve */}
                  <path d={vtPathD} fill="none" stroke="#1E3A5F" strokeWidth="2.6" />

                  {/* Live tangent indicator showing decreasing gradient = a */}
                  {(() => {
                    const cx = vtToX(clampedStokesT);
                    const cy = vtToY(instV);
                    const dtVis = totalSimTime * 0.14;
                    const dvVis = instAccel * dtVis;
                    const x2 = Math.min(vtW - vtPadR, vtToX(clampedStokesT + dtVis));
                    const y2 = Math.max(vtPadT, vtToY(instV + dvVis));
                    return (
                      <>
                        <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#D9531E" strokeWidth="1.8" strokeDasharray="3 2" />
                        <circle cx={cx} cy={cy} r="5.5" fill="#D9531E" stroke="#FCFBF8" strokeWidth="1.8" />
                      </>
                    );
                  })()}

                  <text x={vtPadL - 6} y={vtToY(vt) + 3} textAnchor="end" fill="#2D5A43" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                    vₜ
                  </text>
                  <text x={vtPadL - 6} y={vtH - vtPadB + 3} textAnchor="end" fill="#8C857B" fontSize="9" fontFamily="monospace">
                    0
                  </text>
                  <text x={vtW - vtPadR} y={vtH - 10} textAnchor="end" fill="#6B6359" fontSize="9.5">
                    Time t (s)
                  </text>
                  <text x={vtPadL + 8} y={vtH - vtPadB - 10} fill="#9A7228" fontSize="9.5" fontWeight="600">
                    斜率 Gradient = a = {instAccel.toFixed(2)} m/s² → 0
                  </text>
                </svg>

                {/* Time Scrubber */}
                <div className="mt-3 flex items-center gap-3 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-3.5 py-2.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6359]">時間進度</span>
                  <input
                    type="range"
                    min={0}
                    max={totalSimTime}
                    step={totalSimTime / 200}
                    value={clampedStokesT}
                    onChange={(e) => {
                      setIsDropping(false);
                      setStokesTime(parseFloat(e.target.value));
                    }}
                    className="flex-1 cursor-pointer"
                  />
                  <span className="w-24 text-right font-mono text-xs font-semibold text-[#1C1917]">
                    {((clampedStokesT / totalSimTime) * 100).toFixed(0)}% (5τ)
                  </span>
                </div>
              </div>
            </div>

            {/* Live Clickable Stokes Readout Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {[
                {
                  id: 'stk-w',
                  label: '重力 Weight W',
                  val: fmtMilliN(weightN),
                  cls: 'text-[#9B2C2C]',
                  snippet: `W = (4/3)πr³ρ_s g = ${fmtMilliN(weightN)}（向下恆定）。`,
                },
                {
                  id: 'stk-u',
                  label: '浮力 Upthrust U',
                  val: fmtMilliN(upthrustN),
                  cls: 'text-[#1E3A5F]',
                  snippet: `U = (4/3)πr³ρ_f g = ${fmtMilliN(upthrustN)}（向上恆定）。`,
                },
                {
                  id: 'stk-fd',
                  label: '黏滯阻力 F_d = 6πηrv',
                  val: fmtMilliN(dragN),
                  cls: 'text-[#9A7228]',
                  snippet: `目前 F_d = ${fmtMilliN(dragN)}，當達到終端速度時 F_d = W − U = ${fmtMilliN(netGravityN)}。`,
                },
                {
                  id: 'stk-fnet',
                  label: '向下淨力 F_net',
                  val: fmtMilliN(netForceN),
                  cls: 'text-[#D9531E]',
                  snippet: `F_net = W − U − F_d = ${fmtMilliN(netForceN)}，隨下落過程逐漸降為 0。`,
                },
                {
                  id: 'stk-a',
                  label: '瞬時加速度 a',
                  val: `${instAccel.toFixed(2)} m/s²`,
                  cls: 'text-[#1C1917]',
                  snippet: `初始加速度為 (1 − ρ_f/ρ_s)g = ${initAccel.toFixed(2)} m/s²，逐漸減小至 0。`,
                },
                {
                  id: 'stk-vt',
                  label: '終端速度 vₜ',
                  val: `${vt >= 0.01 ? vt.toFixed(3) : vt.toExponential(2)} m/s`,
                  cls: 'text-[#2D5A43]',
                  snippet: `由 W = U + 6πηrvₜ 推導得 vₜ = 2r²(ρ_s − ρ_f)g / (9η)！注意 vₜ ∝ r²（半徑加倍，終端速度變 4 倍！）。`,
                },
              ].map((card) => (
                <button
                  key={card.id}
                  type="button"
                  data-askable="true"
                  onClick={() => askStokes(card.id, card.label, card.snippet)}
                  className="group rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/40"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
                    <span>{card.label}</span>
                    <span className="transition group-hover:text-[#D9531E]">↗</span>
                  </div>
                  <div className={`mt-1.5 font-mono text-base font-semibold ${card.cls}`}>{card.val}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Fluid, Temperature, Sphere Controls */}
          <div className="space-y-3.5 rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] p-4 xl:col-span-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C857B]">
              <Sliders className="h-3.5 w-3.5 text-[#D9531E]" />
              流體與球體參數
            </div>

            {/* Fluid Presets */}
            <div>
              <div className="mb-1.5 text-xs text-[#6B6359]">流體種類 Fluid</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(FLUIDS) as FluidKey[]).map((fk) => {
                  const fl = FLUIDS[fk];
                  const active = fluidKey === fk;
                  return (
                    <button
                      key={fk}
                      type="button"
                      onClick={() => {
                        setFluidKey(fk);
                        setStokesTime(0);
                      }}
                      className={`rounded-sm border px-2 py-2 text-center transition ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                          : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{fl.nameZh}</div>
                      <div className={`text-[10px] ${active ? 'text-[#CFC5AE]' : 'text-[#6B6359]'}`}>{fl.nameEn}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Temperature Slider -> Dynamic Viscosity */}
            <div className="rounded-sm border border-[#E5DEC9] bg-white p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#1C1917]">
                  <Thermometer className="h-3.5 w-3.5 text-[#9B2C2C]" strokeWidth={1.7} />
                  液體溫度 Temperature (T)
                </span>
                <span className="font-mono font-semibold text-[#9B2C2C]">{tempC}°C</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={1}
                value={tempC}
                onChange={(e) => setTempC(parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  askStokes(
                    'temp-viscosity',
                    '溫度對液體黏度 η 的影響 (Temperature & Viscosity)',
                    `溫度升高至 ${tempC}°C 時，液體分子動能增大、分子間作用力減弱，黏度 η 顯著下降至 ${
                      eta >= 0.01 ? eta.toFixed(3) : eta.toExponential(2)
                    } Pa s，令終端速度 vₜ 大幅上升！（注意：氣體剛好相反！）`
                  )
                }
                className="group mt-2.5 flex w-full items-center justify-between rounded-sm border border-[#E5DEC9] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] transition hover:border-[#D9531E]"
              >
                <span className="text-[#6B6359]">動態黏度 η(T)</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#9A7228]">
                  {eta >= 0.01 ? eta.toFixed(3) : eta.toExponential(2)} Pa s
                  <span className="text-[10px] font-normal text-[#8C857B] transition group-hover:text-[#D9531E]">↗</span>
                </span>
              </button>
            </div>

            {/* Sphere Radius r */}
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#6B6359]">球體半徑 Radius (r)</span>
                <span className="font-mono font-semibold text-[#1E3A5F]">{radiusMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={6.0}
                step={0.1}
                value={radiusMm}
                onChange={(e) => setRadiusMm(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            {/* Sphere Material / Density */}
            <div>
              <div className="mb-1.5 text-xs text-[#6B6359]">球體材質與密度 Sphere Density (ρₛ)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(SPHERES) as SphereKey[]).map((sk) => {
                  const sp = SPHERES[sk];
                  const active = sphereKey === sk;
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setSphereKey(sk)}
                      className={`rounded-sm border px-2 py-2 text-center transition ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                          : 'border-[#D6CEBC] bg-white text-[#1C1917] hover:border-[#1C1917]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{sp.nameZh}</div>
                      <div className={`font-mono text-[10px] ${active ? 'text-[#CFC5AE]' : 'text-[#6B6359]'}`}>{sp.density}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clickable Terminal Velocity Formula Card */}
            <button
              type="button"
              data-askable="true"
              onClick={() =>
                askStokes(
                  'vt-formula',
                  '終端速度公式推導 vₜ = 2r²(ρₛ − ρ_f)g / 9η',
                  `請一步步用 W = U + F_d（即 4/3 πr³ρₛg = 4/3 πr³ρ_f g + 6πηrvₜ）推導出終端速度公式，並解釋為何 r 加倍時 vₜ 會變 4 倍！`
                )
              }
              className="group w-full rounded-sm border border-[#E5DEC9] bg-white p-3.5 text-left transition hover:border-[#D9531E] hover:bg-[#FBF4EE]/50"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8C857B]">
                <span>WPH11 必考推導公式（點擊問 AI）</span>
                <span className="transition group-hover:text-[#D9531E]">Ask ↗</span>
              </div>
              <div className="mt-2 font-mono text-xs font-bold text-[#1C1917]">
                vₜ = 2r²(ρₛ − ρ_f)g / (9η)
              </div>
              <div className="mt-1 text-[10px] text-[#6B6359]">
                平衡條件：W = U + F_d（6πηrvₜ）
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialsFluidsLab;
