import React, { useState } from 'react';
import { ArrowUpRight, Pause, Play, RotateCw } from 'lucide-react';
import { LabProps, TopicId } from '../../types/physics';
import {
  CameraPreset,
  Physics3DViewport,
  Scene3DMode,
} from '../three/Physics3DViewport';

interface ExhibitDef {
  id: Scene3DMode;
  roman: string;
  unit: 'WPH11' | 'WPH12';
  topicId: TopicId;
  conceptKey: string;
  titleZh: string;
  titleEn: string;
  caption: string;
}

const EXHIBITS: ExhibitDef[] = [
  {
    id: 'projectile3d',
    roman: 'I',
    unit: 'WPH11',
    topicId: 'kinematics-dynamics',
    conceptKey: 'projectile-motion',
    titleZh: '3D 拋體空間軌跡與速度向量',
    titleEn: '3D Projectile & Velocity Triad',
    caption: '即時觀察水平勻速 vx（普魯士藍）、垂直變速 vy（黃銅）與合速度 v（赤陶橙），以及空氣阻力對稱性破缺（勃根地紅）。',
  },
  {
    id: 'inclined3d',
    roman: 'II',
    unit: 'WPH11',
    topicId: 'forces-moments-energy',
    conceptKey: 'inclined-plane',
    titleZh: '3D 斜面剛體受力分析裝置',
    titleEn: '3D Inclined Plane Apparatus',
    caption: '從剛體質心立體展開重力 mg（勃根地紅）、正向支持力 R（普魯士藍）、下滑分力 mg sinθ（赤陶橙）及摩擦力 Ff（賽車綠）。',
  },
  {
    id: 'lattice3d',
    roman: 'III',
    unit: 'WPH11',
    topicId: 'materials',
    conceptKey: 'young-modulus',
    titleZh: '3D 金屬晶格拉伸形變與楊氏模量',
    titleEn: '3D Crystal Lattice Tensile Strain',
    caption: '微觀立體呈現金屬原子晶格受拉應力時的軸向伸長與橫向泊松收縮，鍵結由彈性（賽車綠）過渡至屈服（赤陶橙）與塑性形變（勃根地紅）。',
  },
  {
    id: 'polarisation3d',
    roman: 'IV',
    unit: 'WPH12',
    topicId: 'waves-quantum',
    conceptKey: 'phase-path-diff',
    titleZh: '3D 電磁橫波與旋轉偏振濾光片',
    titleEn: "3D Transverse Wave & Malus's Law",
    caption: '立體展示正交電場（赤陶橙）與磁場（普魯士藍）橫波通過可旋轉偏振片後的穿透波振幅衰減（I = I₀ cos²θ）。',
  },
];

export const ThreeDPhysicsLab: React.FC<LabProps> = ({ onAsk }) => {
  const [mode, setMode] = useState<Scene3DMode>('projectile3d');
  const [playing, setPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  // Scene parameters
  const [speed, setSpeed] = useState(24);
  const [angle, setAngle] = useState(48);
  const [drag, setDrag] = useState(true);

  const [slopeAngle, setSlopeAngle] = useState(28);
  const [frictionMu, setFrictionMu] = useState(0.22);

  const [strainPct, setStrainPct] = useState(16);

  const [polariserAngle, setPolariserAngle] = useState(35);
  const [waveFreq, setWaveFreq] = useState(1.1);

  const activeExhibit = EXHIBITS.find((e) => e.id === mode) ?? EXHIBITS[0];

  // Derived live metrics
  const g = 9.81;
  const rad = (angle * Math.PI) / 180;
  const rangeM = (speed * speed * Math.sin(2 * rad)) / g;
  const maxHeightM = (speed * speed * Math.sin(rad) * Math.sin(rad)) / (2 * g);

  const slopeRad = (slopeAngle * Math.PI) / 180;
  const accSlope = Math.max(0, g * (Math.sin(slopeRad) - frictionMu * Math.cos(slopeRad)));
  const isStatic = accSlope <= 0.01;

  const strainStage =
    strainPct < 16 ? '彈性區 (Elastic Region)' : strainPct < 28 ? '屈服過渡 (Yield Point)' : '塑性滑移 (Plastic Deformation)';

  const malusTransmission = Math.cos((polariserAngle * Math.PI) / 180) ** 2;

  const triggerPreset = (p: CameraPreset) => {
    setCameraPreset(p);
    setCameraTrigger((c) => c + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header & Exhibit Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5DEC9] pb-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9531E] font-semibold">
            3D WebGL Sculpture · Interactive Instruments
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#1C1917] mt-0.5">
            {activeExhibit.titleZh}
          </h2>
          <p className="text-xs text-[#6B6359] mt-1 max-w-2xl">{activeExhibit.caption}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {EXHIBITS.map((ex) => {
            const active = ex.id === mode;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setMode(ex.id)}
                className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4]'
                    : 'border-[#E5DEC9] bg-[#FAF8F4] text-[#57534E] hover:border-[#1C1917]'
                }`}
              >
                <span className="font-editorial mr-1.5">{ex.roman}.</span>
                {ex.titleZh.replace(/^3D\s*/, '').slice(0, 6)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D Stage + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 3D Viewport */}
        <div className="lg:col-span-8 space-y-3">
          <Physics3DViewport
            mode={mode}
            params={{
              speed,
              angle,
              drag,
              slopeAngle,
              frictionMu,
              strainPct,
              polariserAngle,
              waveFreq,
            }}
            playing={playing}
            autoRotate={autoRotate}
            cameraPreset={cameraPreset}
            cameraTrigger={cameraTrigger}
            heightClass="h-[420px] md:h-[460px]"
          />

          {/* Camera & Playback Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#E5DEC9] bg-[#FAF8F4] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 bg-[#1C1917] hover:bg-[#D9531E] px-3.5 py-1.5 text-xs text-[#FAF8F4] transition-colors cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? '暫停動態' : '播放動態'}
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  autoRotate
                    ? 'border-[#D9531E] bg-[#FBF4EE] text-[#B84214]'
                    : 'border-[#D6CEBC] bg-white text-[#57534E] hover:border-[#1C1917]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                自動環繞
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#8C857B] mr-1">
                Camera
              </span>
              {(
                [
                  { id: 'iso', label: '等軸 3D' },
                  { id: 'front', label: '正視' },
                  { id: 'top', label: '俯視' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => triggerPreset(cam.id)}
                  className={`border px-2.5 py-1 transition-colors cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'border-[#1C1917] bg-white text-[#1C1917] font-medium'
                      : 'border-[#E5DEC9] bg-transparent text-[#6B6359] hover:border-[#1C1917]'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls & Click-to-Ask Telemetry */}
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-[#E5DEC9] bg-[#FAF8F4] p-5 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9531E] font-semibold">
              Instrument Parameters
            </p>

            {mode === 'projectile3d' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">初速度 u</span>
                    <span className="font-mono font-medium text-[#1C1917]">{speed} m s⁻¹</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={34}
                    step={1}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">仰角 θ</span>
                    <span className="font-mono font-medium text-[#1C1917]">{angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={75}
                    step={1}
                    value={angle}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <label className="flex items-center justify-between pt-2 border-t border-[#E5DEC9] text-xs text-[#1C1917] cursor-pointer">
                  <span>對比空氣阻力軌跡（勃根地紅）</span>
                  <input
                    type="checkbox"
                    checked={drag}
                    onChange={(e) => setDrag(e.target.checked)}
                    className="accent-[#D9531E]"
                  />
                </label>
              </>
            )}

            {mode === 'inclined3d' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">斜面傾角 θ</span>
                    <span className="font-mono font-medium text-[#1C1917]">{slopeAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={1}
                    value={slopeAngle}
                    onChange={(e) => setSlopeAngle(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">摩擦係數 μ</span>
                    <span className="font-mono font-medium text-[#1C1917]">{frictionMu.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.65}
                    step={0.02}
                    value={frictionMu}
                    onChange={(e) => setFrictionMu(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </>
            )}

            {mode === 'lattice3d' && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#57534E]">軸向拉伸應變（視覺放大）</span>
                  <span className="font-mono font-medium text-[#1C1917]">{strainPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={38}
                  step={1}
                  value={strainPct}
                  onChange={(e) => setStrainPct(Number(e.target.value))}
                  className="w-full"
                />
                <p className="text-[11px] text-[#6B6359] pt-1">
                  狀態：<strong className="text-[#1C1917]">{strainStage}</strong>
                </p>
              </div>
            )}

            {mode === 'polarisation3d' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">偏振片旋轉角 θ</span>
                    <span className="font-mono font-medium text-[#1C1917]">{polariserAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={1}
                    value={polariserAngle}
                    onChange={(e) => setPolariserAngle(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">波傳播頻率速度</span>
                    <span className="font-mono font-medium text-[#1C1917]">{waveFreq.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={waveFreq}
                    onChange={(e) => setWaveFreq(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </>
            )}
          </div>

          {/* Click-to-Ask Live Telemetry Cards */}
          <div className="space-y-2.5">
            {mode === 'projectile3d' && (
              <>
                <button
                  type="button"
                  data-askable="true"
                  onClick={() =>
                    onAsk({
                      id: '3d-proj-range',
                      topicId: 'kinematics-dynamics',
                      title: '3D 拋體水平射程與最高點高度',
                      snippet: `u = ${speed} m/s, θ = ${angle}° → Range = ${rangeM.toFixed(1)} m, Hmax = ${maxHeightM.toFixed(1)} m`,
                      sourceType: 'simulation',
                      conceptKey: 'projectile-motion',
                      extraContext: `3D 模擬當前設定：初速 u=${speed} m/s、仰角 θ=${angle}°、射程 ${rangeM.toFixed(1)} m、最高點 ${maxHeightM.toFixed(1)} m。點解最高點時合速度唔係 0？`,
                    })
                  }
                  className="w-full border border-[#E5DEC9] bg-white p-4 text-left hover:border-[#D9531E] transition-colors cursor-pointer"
                >
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                    <span>Ideal Range & Apex</span>
                    <span className="inline-flex items-center gap-0.5 text-[#D9531E]">
                      Ask <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-[#1C1917]">
                    R = {rangeM.toFixed(1)} m · Hmax = {maxHeightM.toFixed(1)} m
                  </p>
                </button>
              </>
            )}

            {mode === 'inclined3d' && (
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  onAsk({
                    id: '3d-inc-acc',
                    topicId: 'forces-moments-energy',
                    title: '3D 斜面加速度與靜止條件 (mg sinθ vs μ mg cosθ)',
                    snippet: `θ = ${slopeAngle}°, μ = ${frictionMu.toFixed(2)} → a = ${accSlope.toFixed(2)} m/s²`,
                    sourceType: 'simulation',
                    conceptKey: 'inclined-plane',
                    extraContext: `3D 斜面模擬當前：傾角 ${slopeAngle}°、摩擦係數 μ=${frictionMu.toFixed(2)}、加速度 ${accSlope.toFixed(2)} m/s²（${isStatic ? '靜止' : '加速下滑'}）。`,
                  })
                }
                className="w-full border border-[#E5DEC9] bg-white p-4 text-left hover:border-[#D9531E] transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>Down-Slope Acceleration</span>
                  <span className="inline-flex items-center gap-0.5 text-[#D9531E]">
                    Ask <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-sm font-semibold text-[#1C1917]">
                  a = {accSlope.toFixed(2)} m s⁻² · {isStatic ? '靜止平衡' : '加速下滑'}
                </p>
              </button>
            )}

            {mode === 'lattice3d' && (
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  onAsk({
                    id: '3d-lat-strain',
                    topicId: 'materials',
                    title: '3D 晶格彈性形變 vs 塑性滑移 (Young Modulus)',
                    snippet: `Visual Strain = ${strainPct}% (${strainStage})`,
                    sourceType: 'simulation',
                    conceptKey: 'young-modulus',
                    extraContext: `學生喺 3D 晶格模擬拉到 ${strainPct}%（${strainStage}），想了解微觀原子間距變化點樣對應宏觀 Stress–Strain 曲線嘅彈性區同塑性區。`,
                  })
                }
                className="w-full border border-[#E5DEC9] bg-white p-4 text-left hover:border-[#D9531E] transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>Microscopic Lattice State</span>
                  <span className="inline-flex items-center gap-0.5 text-[#D9531E]">
                    Ask <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#1C1917]">{strainStage}</p>
              </button>
            )}

            {mode === 'polarisation3d' && (
              <button
                type="button"
                data-askable="true"
                onClick={() =>
                  onAsk({
                    id: '3d-pol-malus',
                    topicId: 'waves-quantum',
                    title: "橫波偏振與馬呂斯定律 (Malus's Law I = I₀ cos²θ)",
                    snippet: `θ = ${polariserAngle}° → Transmitted Intensity = ${(malusTransmission * 100).toFixed(1)}% I₀`,
                    sourceType: 'simulation',
                    conceptKey: 'phase-path-diff',
                    extraContext: `3D 偏振模擬中，偏振片旋轉至 ${polariserAngle}°，穿透光強為 ${(malusTransmission * 100).toFixed(1)}% I₀。點解只有橫波 (transverse waves) 先可以偏振，聲波唔得？`,
                  })
                }
                className="w-full border border-[#E5DEC9] bg-white p-4 text-left hover:border-[#D9531E] transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">
                  <span>Transmitted Intensity (I / I₀)</span>
                  <span className="inline-flex items-center gap-0.5 text-[#D9531E]">
                    Ask <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-sm font-semibold text-[#1C1917]">
                  {(malusTransmission * 100).toFixed(1)}% · cos²({polariserAngle}°)
                </p>
              </button>
            )}

            {/* Vector Legend */}
            <div className="border border-[#E5DEC9] bg-white p-4 text-[11px] text-[#57534E] space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#8C857B] mb-2">
                Pigment Legend
              </p>
              {mode === 'projectile3d' && (
                <>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#D9531E] mr-2 align-middle" />赤陶橙：理想拋物線與合速度 v</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#1E3A5F] mr-2 align-middle" />普魯士藍：水平恆速分量 vx</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#B88B3B] mr-2 align-middle" />黃銅：垂直速度分量 vy</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#9B2C2C] mr-2 align-middle" />勃根地紅：空氣阻力真實軌跡</p>
                </>
              )}
              {mode === 'inclined3d' && (
                <>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#9B2C2C] mr-2 align-middle" />勃根地紅：垂直重力 W = mg</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#1E3A5F] mr-2 align-middle" />普魯士藍：斜面支持力 R = mg cosθ</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#D9531E] mr-2 align-middle" />赤陶橙：沿斜面下滑力 mg sinθ</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#2D5A43] mr-2 align-middle" />賽車綠：沿斜面向上摩擦力 Ff</p>
                </>
              )}
              {mode === 'lattice3d' && (
                <>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#2D5A43] mr-2 align-middle" />賽車綠：遵守 Hooke&apos;s Law 彈性伸長</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#D9531E] mr-2 align-middle" />赤陶橙：接近屈服點與外加拉力 F</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#9B2C2C] mr-2 align-middle" />勃根地紅：原子面滑移（塑性形變）</p>
                </>
              )}
              {mode === 'polarisation3d' && (
                <>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#D9531E] mr-2 align-middle" />赤陶橙：入射垂直電場 E-field</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#1E3A5F] mr-2 align-middle" />普魯士藍：正交水平磁場 B-field</p>
                  <p><span className="inline-block w-2.5 h-2.5 bg-[#2D5A43] mr-2 align-middle" />賽車綠：穿透偏振波（振幅 ∝ cosθ）</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
