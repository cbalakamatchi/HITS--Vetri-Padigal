export type StreamId =
  | 'class10'
  | 'class12_biomaths'
  | 'class12_cs'
  | 'class12_commerce';

export type AvatarId =
  | 'tech_coder'
  | 'science_explorer'
  | 'math_strategist'
  | 'arts_scholar'
  | 'captain_achiever';

export type EntryMode = 'subject' | 'whole';

export interface SubjectMark {
  id: string;
  name: string;
  obtained: number;
  max: number;
}

export interface StudentProfile {
  studentId: string;
  studentName: string;
  stream: StreamId;
  avatarId: AvatarId;
  createdAt: string;
  lastLoginAt: string;
}

export interface SubjectPrediction {
  name: string;
  previous: number;
  max: number;
  predicted: number;
  gain: number;
  priority: 'focus' | 'steady' | 'excel';
  tip: string;
}

export interface CareerPathway {
  title: string;
  cutoffPercent: number;
  status: 'Unlocked' | 'Within Reach' | 'Stretch Goal';
  description: string;
}

export interface ActionStep {
  title: string;
  target: string;
  impact: string;
}

export interface PredictionReport {
  recordId?: string;
  entryMode: EntryMode;
  stream: StreamId;
  previousTotal: number;
  previousMax: number;
  previousPercent: number;
  predictedTotal: number;
  predictedMax: number;
  predictedPercent: number;
  safeTotal: number;
  optimisticTotal: number;
  deltaMarks: number;
  currentStepIndex: number;
  predictedStepIndex: number;
  subjectPredictions: SubjectPrediction[];
  unlockedPathways: CareerPathway[];
  coachSummary: string;
  actionPlan: ActionStep[];
  vetriMantra: string;
  createdAt: string;
}

export interface SavedMarkRecord {
  recordId: string;
  studentName: string;
  entryMode: EntryMode;
  stream: StreamId;
  previousTotal: number;
  previousMax: number;
  predictedTotal: number;
  predictedMax: number;
  predictedPercent: number;
  stepName: string;
  createdAt: string;
  subjectsJson: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface QuizQuestion {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type BoardType = 'cbse' | 'stateboard';

export type SyllabusSubject =
  | 'Physics'
  | 'Chemistry'
  | 'Mathematics'
  | 'Biology'
  | 'Computer Science';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface StudyPack {
  board: BoardType;
  subject: SyllabusSubject;
  chapter: string;
  flashcards: FlashcardItem[];
  matches: MatchPair[];
  quiz: QuizQuestion[];
  source: 'core' | 'ai';
}
