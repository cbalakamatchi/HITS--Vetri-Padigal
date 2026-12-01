import { StreamId, SubjectMark } from '../types';

export interface StreamPreset {
  id: StreamId;
  label: string;
  shortLabel: string;
  totalMax: number;
  subjects: SubjectMark[];
  pathways: Array<{ title: string; cutoffPercent: number; description: string }>;
}

export interface VictoryStep {
  index: number;
  name: string;
  minPercent: number;
  maxPercent: number;
  milestone: string;
  reward: string;
}

export const VICTORY_STEPS: VictoryStep[] = [
  {
    index: 0,
    name: 'Foundation Builder',
    minPercent: 0,
    maxPercent: 59.99,
    milestone: '0 – 59%',
    reward: 'Core concept clarity & steady pass assurance',
  },
  {
    index: 1,
    name: 'Rising Scholar',
    minPercent: 60,
    maxPercent: 74.99,
    milestone: '60 – 74%',
    reward: 'First-class eligibility & foundational stream entry',
  },
  {
    index: 2,
    name: 'Distinction Climber',
    minPercent: 75,
    maxPercent: 84.99,
    milestone: '75 – 84%',
    reward: 'Distinction honours & merit counselling access',
  },
  {
    index: 3,
    name: 'Honours Crest',
    minPercent: 85,
    maxPercent: 93.99,
    milestone: '85 – 93%',
    reward: 'Premier college cutoffs & tuition scholarship tiers',
  },
  {
    index: 4,
    name: 'Centum Summit',
    minPercent: 94,
    maxPercent: 100,
    milestone: '94 – 100%',
    reward: 'Top merit rank & flagship university admission track',
  },
];

export const STREAM_PRESETS: Record<StreamId, StreamPreset> = {
  class10: {
    id: 'class10',
    label: 'Class 10 Board (SSLC / CBSE)',
    shortLabel: 'Class 10',
    totalMax: 500,
    subjects: [
      { id: 'tamil', name: 'Language / Tamil', obtained: 78, max: 100 },
      { id: 'english', name: 'English', obtained: 82, max: 100 },
      { id: 'maths', name: 'Mathematics', obtained: 74, max: 100 },
      { id: 'science', name: 'Science', obtained: 79, max: 100 },
      { id: 'social', name: 'Social Science', obtained: 84, max: 100 },
    ],
    pathways: [
      {
        title: 'Class 11 Bio-Maths Research Track',
        cutoffPercent: 85,
        description: 'Opens medical, biotechnology, and pure science higher secondary options.',
      },
      {
        title: 'Class 11 Computer Science & Math',
        cutoffPercent: 80,
        description: 'Direct track toward software engineering, AI, and data science.',
      },
      {
        title: 'Commerce & FinTech Foundation',
        cutoffPercent: 70,
        description: 'Prepares for Chartered Accountancy, Economics, and business leadership.',
      },
      {
        title: 'Polytechnic & Applied Design Diploma',
        cutoffPercent: 55,
        description: 'Hands-on mechanical, electrical, or UI design specialization.',
      },
    ],
  },
  class12_biomaths: {
    id: 'class12_biomaths',
    label: 'Class 12 Bio-Maths',
    shortLabel: '12 Bio-Maths',
    totalMax: 600,
    subjects: [
      { id: 'tamil', name: 'Language / Tamil', obtained: 84, max: 100 },
      { id: 'english', name: 'English', obtained: 86, max: 100 },
      { id: 'maths', name: 'Mathematics', obtained: 76, max: 100 },
      { id: 'physics', name: 'Physics', obtained: 72, max: 100 },
      { id: 'chemistry', name: 'Chemistry', obtained: 79, max: 100 },
      { id: 'biology', name: 'Biology', obtained: 88, max: 100 },
    ],
    pathways: [
      {
        title: 'MBBS / Dental / Allied Health Sciences',
        cutoffPercent: 92,
        description: 'High Biology & Chemistry mastery paired with entrance preparation.',
      },
      {
        title: 'B.Tech Biotechnology & Biomedical Engineering',
        cutoffPercent: 82,
        description: 'Blends Biology and Mathematics for modern healthcare innovation.',
      },
      {
        title: 'B.Sc Agriculture & Life Sciences',
        cutoffPercent: 75,
        description: 'Strong career path in agritech, genetics, and environmental science.',
      },
      {
        title: 'Pharmacy & Clinical Research (B.Pharm)',
        cutoffPercent: 65,
        description: 'Essential pharmaceutical formulation and healthcare laboratory degrees.',
      },
    ],
  },
  class12_cs: {
    id: 'class12_cs',
    label: 'Class 12 Computer Science',
    shortLabel: '12 Comp Sci',
    totalMax: 600,
    subjects: [
      { id: 'tamil', name: 'Language / Tamil', obtained: 83, max: 100 },
      { id: 'english', name: 'English', obtained: 85, max: 100 },
      { id: 'maths', name: 'Mathematics', obtained: 81, max: 100 },
      { id: 'physics', name: 'Physics', obtained: 74, max: 100 },
      { id: 'chemistry', name: 'Chemistry', obtained: 77, max: 100 },
      { id: 'cs', name: 'Computer Science', obtained: 91, max: 100 },
    ],
    pathways: [
      {
        title: 'B.E. / B.Tech Computer Science & AI',
        cutoffPercent: 90,
        description: 'Premier engineering merit seats in software systems and machine learning.',
      },
      {
        title: 'B.Tech Electronics, Robotics & ECE',
        cutoffPercent: 82,
        description: 'Hardware systems, embedded intelligence, and semiconductor engineering.',
      },
      {
        title: 'B.Sc Data Science & Cloud Computing',
        cutoffPercent: 72,
        description: 'Focused undergraduate degree in analytics, databases, and web engineering.',
      },
      {
        title: 'BCA & Full-Stack Application Track',
        cutoffPercent: 60,
        description: 'Practical software development degree with rapid industry entry.',
      },
    ],
  },
  class12_commerce: {
    id: 'class12_commerce',
    label: 'Class 12 Commerce & Accountancy',
    shortLabel: '12 Commerce',
    totalMax: 600,
    subjects: [
      { id: 'tamil', name: 'Language / Tamil', obtained: 82, max: 100 },
      { id: 'english', name: 'English', obtained: 84, max: 100 },
      { id: 'commerce', name: 'Commerce', obtained: 86, max: 100 },
      { id: 'accountancy', name: 'Accountancy', obtained: 75, max: 100 },
      { id: 'economics', name: 'Economics', obtained: 80, max: 100 },
      { id: 'bm', name: 'Business Maths / CS', obtained: 78, max: 100 },
    ],
    pathways: [
      {
        title: 'B.Com Honours & Chartered Accountancy',
        cutoffPercent: 90,
        description: 'Top commerce colleges and direct momentum for CA / CMA credentials.',
      },
      {
        title: 'BBA Finance, Analytics & Management',
        cutoffPercent: 80,
        description: 'Corporate strategy, fintech product management, and startup leadership.',
      },
      {
        title: 'B.A. / B.Sc Quantitative Economics',
        cutoffPercent: 74,
        description: 'Policy research, banking analytics, and global market forecasting.',
      },
      {
        title: 'B.Com Corporate Secretaryship',
        cutoffPercent: 62,
        description: 'Governance, corporate law, and enterprise compliance careers.',
      },
    ],
  },
};

export function getStepIndexForPercent(percent: number): number {
  if (percent >= 94) return 4;
  if (percent >= 85) return 3;
  if (percent >= 75) return 2;
  if (percent >= 60) return 1;
  return 0;
}
