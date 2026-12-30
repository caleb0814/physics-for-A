import {
  AttemptRecord,
  ConfusionEvent,
  SkillTag,
  TopicId,
  UserSettings,
} from '../types/physics';
import { TOPICS, TOPIC_MAP } from '../data/syllabus';

const STORAGE_KEYS = {
  ATTEMPTS: 'ial_phy_attempts_v1',
  CONFUSIONS: 'ial_phy_confusions_v1',
  SETTINGS: 'ial_phy_settings_v1',
};

export const DEFAULT_SETTINGS: UserSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  examDate: '2027-05-12',
  targetGrade: 'A',
  languageMode: 'cantonese-tc',
};

export function getISOWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function loadAttempts(): AttemptRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
    return raw ? (JSON.parse(raw) as AttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempts(records: AttemptRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(records));
}

export function loadConfusions(): ConfusionEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFUSIONS);
    return raw ? (JSON.parse(raw) as ConfusionEvent[]) : [];
  } catch {
    return [];
  }
}

export function saveConfusions(events: ConfusionEvent[]): void {
  localStorage.setItem(STORAGE_KEYS.CONFUSIONS, JSON.stringify(events));
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export interface TopicStat {
  topicId: TopicId;
  nameEn: string;
  nameZh: string;
  unit: string;
  priorityWeak: boolean;
  attempts: number;
  correct: number;
  accuracy: number; // 0-100, -1 if untouched
  avgTimeSec: number;
  confusionClicks: number;
  weaknessScore: number; // Higher = more urgent weakness (0-100)
  status: 'urgent' | 'needs-work' | 'on-track' | 'untested';
}

export interface SkillStat {
  skill: SkillTag;
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface ConfusionHotspot {
  conceptKey: string;
  title: string;
  topicId: TopicId;
  count: number;
}

export interface WeeklyTrendPoint {
  weekKey: string;
  label: string;
  attempts: number;
  accuracy: number;
  confusions: number;
}

export interface WeeklyDiagnosticReport {
  currentWeekKey: string;
  daysToExam: number;
  weeksToExam: number;
  totalAttemptsThisWeek: number;
  overallAccuracyThisWeek: number;
  totalAttemptsAllTime: number;
  overallAccuracyAllTime: number;
  totalConfusionsThisWeek: number;
  topicStats: TopicStat[];
  topWeakTopics: TopicStat[];
  skillStats: SkillStat[];
  confusionHotspots: ConfusionHotspot[];
  weeklyTrend: WeeklyTrendPoint[];
  actionPlan: {
    priority: 'High' | 'Medium' | 'Maintenance';
    title: string;
    detail: string;
    targetTopicId: TopicId;
    recommendedAction: 'mcq' | 'lab';
  }[];
  localDiagnosisSummary: string;
}

export function computeDaysToExam(examDateStr: string): number {
  const now = new Date();
  const target = new Date(`${examDateStr}T09:00:00`);
  if (Number.isNaN(target.getTime())) return 130;
  const diff = Math.ceil((target.getTime() - now.getTime()) / 86400000);
  return Math.max(0, diff);
}

export function buildWeeklyReport(
  attempts: AttemptRecord[],
  confusions: ConfusionEvent[],
  examDateStr: string,
  filterWeekOnly: boolean = false
): WeeklyDiagnosticReport {
  const currentWeekKey = getISOWeekKey();
  const daysToExam = computeDaysToExam(examDateStr);
  const weeksToExam = Math.max(1, Math.ceil(daysToExam / 7));

  const thisWeekAttempts = attempts.filter((a) => a.weekKey === currentWeekKey);
  const thisWeekConfusions = confusions.filter((c) => c.weekKey === currentWeekKey);

  const scopedAttempts = filterWeekOnly ? thisWeekAttempts : attempts;
  const scopedConfusions = filterWeekOnly ? thisWeekConfusions : confusions;

  const totalAttemptsThisWeek = thisWeekAttempts.length;
  const overallAccuracyThisWeek =
    totalAttemptsThisWeek > 0
      ? Math.round((thisWeekAttempts.filter((a) => a.correct).length / totalAttemptsThisWeek) * 100)
      : 0;

  const totalAttemptsAllTime = attempts.length;
  const overallAccuracyAllTime =
    totalAttemptsAllTime > 0
      ? Math.round((attempts.filter((a) => a.correct).length / totalAttemptsAllTime) * 100)
      : 0;

  // Per-topic stats
  const topicStats: TopicStat[] = TOPICS.map((topic) => {
    const tAttempts = scopedAttempts.filter((a) => a.topicId === topic.id);
    const tConfusions = scopedConfusions.filter((c) => c.topicId === topic.id);
    const count = tAttempts.length;
    const correct = tAttempts.filter((a) => a.correct).length;
    const accuracy = count > 0 ? Math.round((correct / count) * 100) : -1;
    const avgTimeSec =
      count > 0 ? Math.round(tAttempts.reduce((s, a) => s + a.timeSpentSec, 0) / count) : 0;

    // Weakness score: blends low accuracy, confusion clicks, slow speed (>75s), and student's self-declared priority topics
    let weaknessScore = 0;
    if (count === 0) {
      weaknessScore = topic.priorityWeak ? 72 : 40;
      weaknessScore += Math.min(20, tConfusions.length * 6);
    } else {
      const errorPenalty = (100 - accuracy) * 0.7;
      const confusionPenalty = Math.min(22, tConfusions.length * 5);
      const speedPenalty = avgTimeSec > 75 ? Math.min(12, (avgTimeSec - 75) * 0.25) : 0;
      const priorityBonus = topic.priorityWeak && accuracy < 80 ? 10 : 0;
      weaknessScore = Math.min(100, Math.round(errorPenalty + confusionPenalty + speedPenalty + priorityBonus));
    }

    let status: TopicStat['status'] = 'untested';
    if (count === 0) {
      status = topic.priorityWeak ? 'urgent' : 'untested';
    } else if (accuracy < 60 || weaknessScore >= 65) {
      status = 'urgent';
    } else if (accuracy < 80 || weaknessScore >= 40) {
      status = 'needs-work';
    } else {
      status = 'on-track';
    }

    return {
      topicId: topic.id,
      nameEn: topic.nameEn,
      nameZh: topic.nameZh,
      unit: topic.unit,
      priorityWeak: topic.priorityWeak,
      attempts: count,
      correct,
      accuracy,
      avgTimeSec,
      confusionClicks: tConfusions.length,
      weaknessScore,
      status,
    };
  });

  const topWeakTopics = [...topicStats]
    .sort((a, b) => b.weaknessScore - a.weaknessScore)
    .slice(0, 3);

  // Skill stats
  const allSkills: SkillTag[] = [
    'Calculation',
    'Graph Analysis',
    'Vector Resolution',
    'Concept Trap',
    'Formula Rearrangement',
    'Experimental / Units',
  ];
  const skillStats: SkillStat[] = allSkills.map((skill) => {
    const sAttempts = scopedAttempts.filter((a) => a.skillTag === skill);
    const correct = sAttempts.filter((a) => a.correct).length;
    return {
      skill,
      attempts: sAttempts.length,
      correct,
      accuracy: sAttempts.length > 0 ? Math.round((correct / sAttempts.length) * 100) : -1,
    };
  });

  // Confusion hotspots
  const hotspotMap = new Map<string, ConfusionHotspot>();
  for (const ev of scopedConfusions) {
    const key = `${ev.topicId}::${ev.conceptKey || ev.title}`;
    const existing = hotspotMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      hotspotMap.set(key, {
        conceptKey: ev.conceptKey,
        title: ev.title,
        topicId: ev.topicId,
        count: 1,
      });
    }
  }
  const confusionHotspots = Array.from(hotspotMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Weekly trend across distinct weeks (up to last 5 weeks)
  const weekSet = new Set<string>([currentWeekKey]);
  attempts.forEach((a) => weekSet.add(a.weekKey));
  confusions.forEach((c) => weekSet.add(c.weekKey));
  const sortedWeeks = Array.from(weekSet).sort().slice(-5);

  const weeklyTrend: WeeklyTrendPoint[] = sortedWeeks.map((wk, idx) => {
    const wAttempts = attempts.filter((a) => a.weekKey === wk);
    const wConf = confusions.filter((c) => c.weekKey === wk);
    const acc =
      wAttempts.length > 0
        ? Math.round((wAttempts.filter((a) => a.correct).length / wAttempts.length) * 100)
        : 0;
    return {
      weekKey: wk,
      label: wk === currentWeekKey ? '本週' : `第 ${idx + 1} 週 (${wk.slice(-3)})`,
      attempts: wAttempts.length,
      accuracy: acc,
      confusions: wConf.length,
    };
  });

  // Generate concrete action plan
  const actionPlan = topWeakTopics.map((wt, idx) => {
    const isUntested = wt.attempts === 0;
    const priority: 'High' | 'Medium' | 'Maintenance' =
      idx === 0 ? 'High' : idx === 1 ? 'Medium' : 'Maintenance';
    const detail = isUntested
      ? `你將 ${wt.nameZh} 列為重點突破課題，但暫時未有刷題紀錄。建議先用互動模擬器建立直覺，再做 5 題 WPH11 Past Paper MCQ 摸底！`
      : `目前正確率 ${wt.accuracy}%（做咗 ${wt.attempts} 題，點擊不明白 ${wt.confusionClicks} 次，平均耗時 ${wt.avgTimeSec} 秒）。建議重做錯題並針對點擊過嘅概念再操練。`;

    return {
      priority,
      title: `攻克 ${wt.unit} ${wt.nameEn}（${wt.nameZh}）`,
      detail,
      targetTopicId: wt.topicId,
      recommendedAction: (isUntested || wt.confusionClicks >= 2 ? 'lab' : 'mcq') as 'mcq' | 'lab',
    };
  });

  // Local deterministic coach summary
  const weakest = topWeakTopics[0];
  const weakestSkill = [...skillStats]
    .filter((s) => s.attempts > 0)
    .sort((a, b) => a.accuracy - b.accuracy)[0];

  const hotspotSentence =
    confusionHotspots.length > 0
      ? `你最常按「唔明問 AI」嘅概念係 **${confusionHotspots[0].title}**（${confusionHotspots[0].count} 次），代表呢度係你最大嘅失分盲點。`
      : '你可以多啲喺模擬器同 MCQ 度直接按唔明嘅公式或選項問 AI，系統會自動幫你捉出概念盲點！';

  const localDiagnosisSummary =
    totalAttemptsAllTime === 0
      ? `距離五月 Edexcel IAL 考試仲有 **${daysToExam} 日（約 ${weeksToExam} 星期）**！你揀咗重點突破 **Kinematics & Dynamics**、**Forces, Moments & Energy** 同 **Materials & Fluids**（全部係 WPH11 核心佔分區）。建議今日先去「Past Paper MCQ 刷題場」做 6–8 題 Unit 1 摸底，每週診斷系統就會即時精準鎖定你嘅失分弱項！`
      : `距離五月 IAL 考試仲有 **${daysToExam} 日（約 ${weeksToExam} 星期）**。截至目前你累計完成 **${totalAttemptsAllTime} 題**（總正確率 **${overallAccuracyAllTime}%**，本週 **${totalAttemptsThisWeek} 題 / ${overallAccuracyThisWeek}%**）。\n\n🔴 **本週頭號弱項：${weakest.nameEn}（${weakest.nameZh}）**${
          weakest.accuracy >= 0 ? ` — 正確率僅 ${weakest.accuracy}%` : ' — 尚未開始摸底練習'
        }。${
          weakestSkill
            ? `在解題技能方面，**${weakestSkill.skill}** 表現最弱（${weakestSkill.accuracy}%）。`
            : ''
        }\n\n🔍 ${hotspotSentence}\n\n📅 **今個星期衝刺建議：** 每日花 20 分鐘用視覺化模型推一次受力圖與圖像斜率，並針對 ${TOPIC_MAP[weakest.topicId]?.shortName} 完成至少 8 題限時 MCQ，目標下週將正確率拉上 80%+！`;

  return {
    currentWeekKey,
    daysToExam,
    weeksToExam,
    totalAttemptsThisWeek,
    overallAccuracyThisWeek,
    totalAttemptsAllTime,
    overallAccuracyAllTime,
    totalConfusionsThisWeek: thisWeekConfusions.length,
    topicStats,
    topWeakTopics,
    skillStats,
    confusionHotspots,
    weeklyTrend,
    actionPlan,
    localDiagnosisSummary,
  };
}

/**
 * Generates realistic multi-week sample data so the student can preview
 * how the Weekly Weakness Report & Trend Charts work right away.
 */
export function createDemoProgressData(): {
  attempts: AttemptRecord[];
  confusions: ConfusionEvent[];
} {
  const now = Date.now();
  const dayMs = 86400000;
  const week0 = getISOWeekKey(new Date(now - 14 * dayMs));
  const week1 = getISOWeekKey(new Date(now - 7 * dayMs));
  const week2 = getISOWeekKey(new Date(now));

  const attempts: AttemptRecord[] = [
    // Two weeks ago (baseline)
    { id: 'd1', questionId: 'q-kin-1', topicId: 'kinematics-dynamics', subtopic: 'v-t Graphs', skillTag: 'Graph Analysis', selectedIndex: 1, correct: false, timeSpentSec: 88, timestamp: now - 14 * dayMs, weekKey: week0 },
    { id: 'd2', questionId: 'q-kin-2', topicId: 'kinematics-dynamics', subtopic: 'Projectile Motion', skillTag: 'Vector Resolution', selectedIndex: 0, correct: false, timeSpentSec: 94, timestamp: now - 14 * dayMs, weekKey: week0 },
    { id: 'd3', questionId: 'q-fme-1', topicId: 'forces-moments-energy', subtopic: 'Inclined Plane', skillTag: 'Vector Resolution', selectedIndex: 2, correct: false, timeSpentSec: 102, timestamp: now - 13 * dayMs, weekKey: week0 },
    { id: 'd4', questionId: 'q-mat-1', topicId: 'materials', subtopic: 'Young Modulus', skillTag: 'Formula Rearrangement', selectedIndex: 1, correct: false, timeSpentSec: 90, timestamp: now - 13 * dayMs, weekKey: week0 },
    { id: 'd5', questionId: 'q-wav-1', topicId: 'waves-quantum', subtopic: 'Standing Waves', skillTag: 'Concept Trap', selectedIndex: 1, correct: true, timeSpentSec: 48, timestamp: now - 12 * dayMs, weekKey: week0 },
    { id: 'd6', questionId: 'q-ele-1', topicId: 'electricity', subtopic: 'EMF & Internal Resistance', skillTag: 'Graph Analysis', selectedIndex: 2, correct: true, timeSpentSec: 55, timestamp: now - 12 * dayMs, weekKey: week0 },

    // Last week (improving in kinematics, still weak in moments & materials)
    { id: 'd7', questionId: 'q-kin-3', topicId: 'kinematics-dynamics', subtopic: 'Momentum', skillTag: 'Calculation', selectedIndex: 2, correct: true, timeSpentSec: 60, timestamp: now - 7 * dayMs, weekKey: week1 },
    { id: 'd8', questionId: 'q-kin-4', topicId: 'kinematics-dynamics', subtopic: 'SUVAT', skillTag: 'Calculation', selectedIndex: 0, correct: true, timeSpentSec: 54, timestamp: now - 7 * dayMs, weekKey: week1 },
    { id: 'd9', questionId: 'q-fme-2', topicId: 'forces-moments-energy', subtopic: 'Principle of Moments', skillTag: 'Vector Resolution', selectedIndex: 3, correct: false, timeSpentSec: 105, timestamp: now - 6 * dayMs, weekKey: week1 },
    { id: 'd10', questionId: 'q-fme-3', topicId: 'forces-moments-energy', subtopic: 'Work & Energy', skillTag: 'Calculation', selectedIndex: 1, correct: true, timeSpentSec: 62, timestamp: now - 6 * dayMs, weekKey: week1 },
    { id: 'd11', questionId: 'q-mat-2', topicId: 'materials', subtopic: "Stokes' Law", skillTag: 'Concept Trap', selectedIndex: 0, correct: false, timeSpentSec: 84, timestamp: now - 5 * dayMs, weekKey: week1 },
    { id: 'd12', questionId: 'q-mat-3', topicId: 'materials', subtopic: 'Stress-Strain', skillTag: 'Graph Analysis', selectedIndex: 2, correct: false, timeSpentSec: 79, timestamp: now - 5 * dayMs, weekKey: week1 },

    // This week
    { id: 'd13', questionId: 'q-kin-5', topicId: 'kinematics-dynamics', subtopic: 'Projectile Motion', skillTag: 'Vector Resolution', selectedIndex: 1, correct: true, timeSpentSec: 52, timestamp: now - 2 * dayMs, weekKey: week2 },
    { id: 'd14', questionId: 'q-kin-6', topicId: 'kinematics-dynamics', subtopic: 'Newton Laws', skillTag: 'Concept Trap', selectedIndex: 2, correct: true, timeSpentSec: 46, timestamp: now - 2 * dayMs, weekKey: week2 },
    { id: 'd15', questionId: 'q-fme-4', topicId: 'forces-moments-energy', subtopic: 'Inclined Plane', skillTag: 'Vector Resolution', selectedIndex: 0, correct: false, timeSpentSec: 96, timestamp: now - 1 * dayMs, weekKey: week2 },
    { id: 'd16', questionId: 'q-fme-5', topicId: 'forces-moments-energy', subtopic: 'Principle of Moments', skillTag: 'Calculation', selectedIndex: 1, correct: true, timeSpentSec: 70, timestamp: now - 1 * dayMs, weekKey: week2 },
    { id: 'd17', questionId: 'q-mat-4', topicId: 'materials', subtopic: "Stokes' Law", skillTag: 'Formula Rearrangement', selectedIndex: 3, correct: false, timeSpentSec: 92, timestamp: now - 1 * dayMs, weekKey: week2 },
    { id: 'd18', questionId: 'q-mat-5', topicId: 'materials', subtopic: 'Young Modulus', skillTag: 'Calculation', selectedIndex: 1, correct: false, timeSpentSec: 88, timestamp: now - 3600000, weekKey: week2 },
    { id: 'd19', questionId: 'q-ele-2', topicId: 'electricity', subtopic: 'Potential Divider', skillTag: 'Concept Trap', selectedIndex: 0, correct: true, timeSpentSec: 49, timestamp: now - 1800000, weekKey: week2 },
  ];

  const confusions: ConfusionEvent[] = [
    { id: 'c1', topicId: 'materials', conceptKey: 'stokes-law', title: "Stokes' Law F = 6πηrv & 終端速度", sourceType: 'simulation', timestamp: now - 2 * dayMs, weekKey: week2 },
    { id: 'c2', topicId: 'materials', conceptKey: 'stokes-law', title: "Stokes' Law F = 6πηrv & 終端速度", sourceType: 'mcq-stem', timestamp: now - 1 * dayMs, weekKey: week2 },
    { id: 'c3', topicId: 'materials', conceptKey: 'young-modulus', title: 'Young Modulus 與直徑平方陷阱 (A = πd²/4)', sourceType: 'mcq-option', timestamp: now - 3600000, weekKey: week2 },
    { id: 'c4', topicId: 'forces-moments-energy', conceptKey: 'inclined-plane', title: '斜面分解 mg sinθ vs mg cosθ', sourceType: 'simulation', timestamp: now - 1 * dayMs, weekKey: week2 },
    { id: 'c5', topicId: 'forces-moments-energy', conceptKey: 'moments', title: 'Principle of Moments 垂直距離 d⊥', sourceType: 'mcq-solution', timestamp: now - 6 * dayMs, weekKey: week1 },
    { id: 'c6', topicId: 'kinematics-dynamics', conceptKey: 'projectile-motion', title: '拋體運動水平與垂直分量獨立性', sourceType: 'simulation', timestamp: now - 7 * dayMs, weekKey: week1 },
  ];

  return { attempts, confusions };
}
