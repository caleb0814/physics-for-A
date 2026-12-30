export type TopicId =
  | 'kinematics-dynamics'
  | 'forces-moments-energy'
  | 'materials'
  | 'waves-quantum'
  | 'electricity'
  | 'practical-skills';

export type SkillTag =
  | 'Calculation'
  | 'Graph Analysis'
  | 'Vector Resolution'
  | 'Concept Trap'
  | 'Formula Rearrangement'
  | 'Experimental / Units';

export interface TopicMeta {
  id: TopicId;
  unit: 'WPH11' | 'WPH12' | 'WPH13';
  nameEn: string;
  nameZh: string;
  shortName: string;
  priorityWeak: boolean;
  color: string;
  accentBg: string;
  borderColor: string;
  description: string;
  keyConcepts: string[];
}

export interface AskContext {
  id: string;
  topicId: TopicId;
  title: string;
  snippet: string;
  sourceType: 'simulation' | 'mcq-stem' | 'mcq-option' | 'mcq-solution' | 'formula' | 'selection' | 'report';
  extraContext?: string;
  conceptKey?: string;
}

export interface MCQDiagramSpec {
  type:
    | 'vt-graph'
    | 'st-graph'
    | 'projectile'
    | 'inclined-plane'
    | 'beam-moments'
    | 'stress-strain'
    | 'stokes-sphere'
    | 'collision'
    | 'standing-wave'
    | 'circuit-divider'
    | 'emf-graph'
    | 'photoelectric';
  caption?: string;
  params?: Record<string, number | string>;
}

export interface MCQQuestion {
  id: string;
  paperRef: string; // e.g. "WPH11 • May/June Style"
  topicId: TopicId;
  subtopic: string;
  difficulty: 'Core' | 'Standard' | 'Challenge';
  skillTag: SkillTag;
  stem: string;
  clickableTerms: { label: string; conceptKey: string }[];
  diagram?: MCQDiagramSpec;
  options: [string, string, string, string]; // A, B, C, D
  correctIndex: 0 | 1 | 2 | 3;
  solutionSteps: {
    stepTitle: string;
    detailZh: string;
    formula?: string;
    conceptKey?: string;
  }[];
  distractorNotes: [string, string, string, string]; // Why each option is right/wrong in Cantonese/TC
  markSchemeTip: string;
}

export interface AttemptRecord {
  id: string;
  questionId: string;
  topicId: TopicId;
  subtopic: string;
  skillTag: SkillTag;
  selectedIndex: number;
  correct: boolean;
  timeSpentSec: number;
  timestamp: number; // epoch ms
  weekKey: string; // e.g. "2026-W53"
}

export interface ConfusionEvent {
  id: string;
  topicId: TopicId;
  conceptKey: string;
  title: string;
  sourceType: AskContext['sourceType'];
  timestamp: number;
  weekKey: string;
}

export interface LabVisitEvent {
  labId: string;
  topicId: TopicId;
  timestamp: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  mode?: 'gemini' | 'local';
  contextTitle?: string;
  quickReplies?: string[];
}

export interface UserSettings {
  geminiApiKey: string;
  geminiModel: string;
  examDate: string; // YYYY-MM-DD (default May 2027)
  targetGrade: 'A' | 'B' | 'C';
  languageMode: 'cantonese-tc' | 'english' | 'bilingual';
}

export interface FormulaItem {
  id: string;
  topicId: TopicId;
  unit: 'WPH11' | 'WPH12' | 'WPH13';
  nameEn: string;
  nameZh: string;
  formula: string;
  variables: string;
  examNote: string;
  givenInExam: boolean;
  conceptKey: string;
}

export interface LabProps {
  onAsk: (ctx: AskContext) => void;
}
