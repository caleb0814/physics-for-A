import React from 'react';
import {
  Atom,
  Box,
  Compass,
  Gauge,
  Scale,
  Waves,
  Zap,
} from 'lucide-react';
import { AskContext, TopicId } from '../types/physics';
import { ThreeDPhysicsLab } from './labs/ThreeDPhysicsLab';
import { ProjectileLab } from './labs/ProjectileLab';
import { InclinedPlaneMomentsLab } from './labs/InclinedPlaneMomentsLab';
import { MaterialsFluidsLab } from './labs/MaterialsFluidsLab';
import { CollisionMomentumLab } from './labs/CollisionMomentumLab';
import { WavesQuantumLab } from './labs/WavesQuantumLab';
import { CircuitsEMFLab } from './labs/CircuitsEMFLab';

export interface LabMeta {
  id: string;
  topicId: TopicId;
  unit: 'WPH11' | 'WPH12' | '3D WebGL';
  titleZh: string;
  titleEn: string;
  subtitle: string;
  priority?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

export const LAB_LIST: LabMeta[] = [
  {
    id: 'studio-3d',
    topicId: 'kinematics-dynamics',
    unit: '3D WebGL',
    titleZh: '3D 立體物理視覺工作室（4 大模型）',
    titleEn: '3D Physics Exhibition Studio',
    subtitle: '360° 可旋轉 3D 拋體向量、斜面剛體、晶格形變與電磁橫波偏振',
    priority: true,
    icon: Box,
  },
  {
    id: 'projectile',
    topicId: 'kinematics-dynamics',
    unit: 'WPH11',
    titleZh: '拋體運動與 v-t 圖像',
    titleEn: 'Projectile Motion & SUVAT',
    subtitle: '水平/垂直分量獨立性、空氣阻力對比、同步 vx/vy-t 圖',
    priority: true,
    icon: Compass,
  },
  {
    id: 'inclined-moments',
    topicId: 'forces-moments-energy',
    unit: 'WPH11',
    titleZh: '斜面受力・能量與力矩平衡',
    titleEn: 'Inclined Plane, Energy & Moments',
    subtitle: 'mg sinθ/cosθ 實時受力圖、能量轉換、斜拉繩垂直距離 d⊥',
    priority: true,
    icon: Scale,
  },
  {
    id: 'materials-fluids',
    topicId: 'materials',
    unit: 'WPH11',
    titleZh: '應力應變・楊氏模量與 Stokes 定律',
    titleEn: "Stress-Strain & Stokes' Law",
    subtitle: '延性/脆性/橡膠曲線、直徑平方陷阱、落球終端速度與溫度黏度',
    priority: true,
    icon: Gauge,
  },
  {
    id: 'collision',
    topicId: 'kinematics-dynamics',
    unit: 'WPH11',
    titleZh: '動量守恆與彈性/非彈性碰撞',
    titleEn: 'Momentum & Collisions',
    subtitle: '恢復係數 e、動量守恆 vs 動能損耗、衝量 F-t 圖',
    priority: true,
    icon: Atom,
  },
  {
    id: 'waves-quantum',
    topicId: 'waves-quantum',
    unit: 'WPH12',
    titleZh: '弦上駐波與光電效應',
    titleEn: 'Standing Waves & Photoelectric',
    subtitle: '波節/波腹相位差、閾值頻率 f₀、光強 vs 最大動能 Ekmax',
    icon: Waves,
  },
  {
    id: 'circuits-emf',
    topicId: 'electricity',
    unit: 'WPH12',
    titleZh: '電動勢內阻與分壓器電路',
    titleEn: 'EMF, Internal Resistance & Dividers',
    subtitle: 'V-I 圖截距 ε 與斜率 -r、失壓 Ir、LDR / 熱敏電阻分壓',
    icon: Zap,
  },
];

interface VisualLabsViewProps {
  activeLabId: string;
  onSelectLab: (labId: string) => void;
  onAsk: (ctx: AskContext) => void;
}

export const VisualLabsView: React.FC<VisualLabsViewProps> = ({
  activeLabId,
  onSelectLab,
  onAsk,
}) => {
  const currentLab = LAB_LIST.find((l) => l.id === activeLabId) ?? LAB_LIST[0];

  const renderLab = () => {
    switch (currentLab.id) {
      case 'studio-3d':
        return <ThreeDPhysicsLab onAsk={onAsk} />;
      case 'projectile':
        return <ProjectileLab onAsk={onAsk} />;
      case 'inclined-moments':
        return <InclinedPlaneMomentsLab onAsk={onAsk} />;
      case 'materials-fluids':
        return <MaterialsFluidsLab onAsk={onAsk} />;
      case 'collision':
        return <CollisionMomentumLab onAsk={onAsk} />;
      case 'waves-quantum':
        return <WavesQuantumLab onAsk={onAsk} />;
      case 'circuits-emf':
        return <CircuitsEMFLab onAsk={onAsk} />;
      default:
        return <ProjectileLab onAsk={onAsk} />;
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#D9531E] font-semibold">
            Visual Atelier · 3D &amp; 2D Interactive Instruments
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#1C1917] mt-1">
            物理可視化模型實驗室
          </h1>
          <p className="mt-2 text-sm text-[#6B6359]">
            調整參數即時觀察受力與曲線變化；圖內任何箭嘴、數值或公式均可直接點選，導師會以你當下調校的數值作個別拆解。
          </p>
        </div>

        <p className="text-[11px] uppercase tracking-[0.14em] text-[#8C857B] shrink-0">
          Direct Click · Real-Time Parameters
        </p>
      </div>

      {/* Architectural Lab Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 border-t border-l border-[#E5DEC9] bg-white">
        {LAB_LIST.map((lab, index) => {
          const active = lab.id === currentLab.id;
          return (
            <button
              key={lab.id}
              type="button"
              onClick={() => onSelectLab(lab.id)}
              className={`group relative border-r border-b border-[#E5DEC9] p-4 text-left transition-colors cursor-pointer ${
                active ? 'bg-[#FBF4EE]' : 'bg-white hover:bg-[#FAF8F4]'
              }`}
            >
              {active && <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#D9531E]" />}
              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em]">
                <span className={active ? 'text-[#D9531E] font-semibold' : 'text-[#8C857B]'}>
                  0{index + 1} · {lab.unit}
                </span>
                {lab.priority && (
                  <span className="text-[#B84214] font-medium">重點突破</span>
                )}
              </div>
              <p className="mt-1.5 font-editorial text-lg font-semibold text-[#1C1917] truncate">
                {lab.titleZh}
              </p>
              <p className="text-[11px] text-[#6B6359] line-clamp-1 mt-0.5">{lab.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Active Lab Container */}
      <div className="border border-[#E5DEC9] bg-white p-5 md:p-7">
        {renderLab()}
      </div>
    </div>
  );
};
