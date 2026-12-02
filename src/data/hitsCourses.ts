import { StreamId, SubjectMark } from '../types';

export type HitsDegreeGroup = 'B.Tech' | 'B.Arch' | 'B.Sc.' | 'BCA' | 'B.Com' | 'BBA';

export interface HitsCourse {
  id: string;
  degree: HitsDegreeGroup;
  title: string;
  department: string;
  duration: string;
  minPercent: number;
  strongMatchPercent: number;
  eligibleStreams: StreamId[];
  requiresMath?: boolean;
  requiresPcm?: boolean;
  entranceExam: string;
  highlights: string;
}

export interface HitsCourseMatch extends HitsCourse {
  status: 'Strong Match' | 'Eligible' | 'Stretch Goal';
  percentGap: number;
  eligibilityNote: string;
}

export const HITS_COURSES: HitsCourse[] = [
  {
    id: 'hits-btech-aero',
    degree: 'B.Tech',
    title: 'B.Tech Aeronautical Engineering',
    department: 'School of Aeronautical Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 78,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'Aircraft design, aerodynamics, propulsion & wind-tunnel labs at Padur campus.',
  },
  {
    id: 'hits-btech-aerospace',
    degree: 'B.Tech',
    title: 'B.Tech Aerospace Engineering',
    department: 'School of Aeronautical Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 82,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'Spacecraft structures, orbital mechanics, rocketry & satellite systems.',
  },
  {
    id: 'hits-btech-cse-ai',
    degree: 'B.Tech',
    title: 'B.Tech Computer Science & Engg (AI & ML / Gen AI)',
    department: 'School of Computing Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 85,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'Industry-integrated tracks with Google (Gen AI, Cloud Security) & IBM (AI/ML).',
  },
  {
    id: 'hits-btech-cse-cyber',
    degree: 'B.Tech',
    title: 'B.Tech CSE (Cyber Security / Data Science / IoT)',
    department: 'School of Computing Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 80,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'Hands-on blockchain, cloud virtualization & ethical hacking specializations.',
  },
  {
    id: 'hits-btech-ece',
    degree: 'B.Tech',
    title: 'B.Tech Electronics & Communication (ECE)',
    department: 'School of Electrical Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 75,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'VLSI design, embedded robotics, 5G telecom & avionics instrumentation.',
  },
  {
    id: 'hits-btech-mech',
    degree: 'B.Tech',
    title: 'B.Tech Mechanical & Mechatronics Engineering',
    department: 'School of Mechanical Sciences',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 72,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'HITSEEE',
    highlights: 'Autonomous robotics, EV powertrains, CAD/CAM & smart manufacturing.',
  },
  {
    id: 'hits-btech-biotech',
    degree: 'B.Tech',
    title: 'B.Tech Biotechnology (incl. Synthetic Biology)',
    department: 'Department of Biotechnology',
    duration: '4 Years',
    minPercent: 50,
    strongMatchPercent: 76,
    eligibleStreams: ['class12_biomaths', 'class12_cs', 'class10'],
    entranceExam: 'HITSEEE',
    highlights: 'Bioprocess engineering, genetics, bioinformatics & healthcare innovation.',
  },
  {
    id: 'hits-barch',
    degree: 'B.Arch',
    title: 'B.Arch (Bachelor of Architecture)',
    department: 'School of Planning, Architecture & Design Excellence',
    duration: '5 Years',
    minPercent: 50,
    strongMatchPercent: 78,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'NATA / JEE Paper 2',
    highlights: 'Sustainable urban design, digital architectural studios & heritage conservation.',
  },
  {
    id: 'hits-bsc-ai',
    degree: 'B.Sc.',
    title: 'B.Sc. Computer Science / AI & Data Analytics',
    department: 'School of Liberal Arts & Applied Sciences',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 70,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class12_commerce', 'class10'],
    requiresMath: true,
    entranceExam: 'Merit + Counselling',
    highlights: 'Applied Python, statistical modeling, gaming design & analytics foundation.',
  },
  {
    id: 'hits-bsc-aviation',
    degree: 'B.Sc.',
    title: 'B.Sc. Aviation / Aircraft Maintenance Science',
    department: 'School of Aeronautical Sciences',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 68,
    eligibleStreams: ['class12_cs', 'class12_biomaths', 'class10'],
    requiresPcm: true,
    entranceExam: 'Merit + Counselling',
    highlights: 'Flight operations, airframe systems & aviation industry readiness.',
  },
  {
    id: 'hits-bsc-biotech',
    degree: 'B.Sc.',
    title: 'B.Sc. Biotechnology / Visual Communication',
    department: 'School of Liberal Arts & Applied Sciences',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 68,
    eligibleStreams: ['class12_biomaths', 'class12_cs', 'class12_commerce', 'class10'],
    entranceExam: 'Merit + Interview',
    highlights: 'Molecular life sciences & creative media production tracks.',
  },
  {
    id: 'hits-bca-general',
    degree: 'BCA',
    title: 'BCA - General',
    department: 'Department of Computer Applications',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 68,
    eligibleStreams: ['class12_cs', 'class12_commerce', 'class12_biomaths', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Full-stack web development, core programming, data structures & software project labs.',
  },
  {
    id: 'hits-bca-dbms',
    degree: 'BCA',
    title: 'BCA - Database Management Systems',
    department: 'Department of Computer Applications',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 72,
    eligibleStreams: ['class12_cs', 'class12_commerce', 'class12_biomaths', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Advanced SQL, relational database design, data warehousing & high-performance querying.',
  },
  {
    id: 'hits-bca-cyber',
    degree: 'BCA',
    title: 'BCA - Cyber Security',
    department: 'Department of Computer Applications',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 76,
    eligibleStreams: ['class12_cs', 'class12_commerce', 'class12_biomaths', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Ethical hacking, network defense, cryptography, vulnerability assessment & digital forensics.',
  },
  {
    id: 'hits-bca-ai-data',
    degree: 'BCA',
    title: 'BCA - Artificial Intelligence and Data Engineering',
    department: 'Department of Computer Applications',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 80,
    eligibleStreams: ['class12_cs', 'class12_commerce', 'class12_biomaths', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Machine learning pipelines, data engineering, Python analytics, and neural network models.',
  },
  {
    id: 'hits-bca-ai-cloud',
    degree: 'BCA',
    title: 'BCA - Artificial Intelligence with Cloud Services',
    department: 'Department of Computer Applications',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 82,
    eligibleStreams: ['class12_cs', 'class12_commerce', 'class12_biomaths', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Cloud architecture (AWS/Azure), Gen AI deployment, containerization, and distributed serverless apps.',
  },
  {
    id: 'hits-bcom',
    degree: 'B.Com',
    title: 'B.Com (Accounting & Finance / Banking & FinTech)',
    department: 'School of Management',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 72,
    eligibleStreams: ['class12_commerce', 'class10'],
    entranceExam: 'Merit + Counselling',
    highlights: 'Corporate accounting, financial technology, taxation & CA/CMA foundation.',
  },
  {
    id: 'hits-bba',
    degree: 'BBA',
    title: 'BBA (Business Administration / Aviation & Logistics)',
    department: 'School of Management',
    duration: '3 Years',
    minPercent: 50,
    strongMatchPercent: 68,
    eligibleStreams: ['class12_commerce', 'class12_cs', 'class12_biomaths', 'class10'],
    entranceExam: 'HITSCAT / Merit',
    highlights: 'Management leadership, supply chain, aviation ops & startup entrepreneurship.',
  },
];

export function evaluateHitsCourses(
  stream: StreamId,
  predictedPercent: number,
  subjects: SubjectMark[]
): HitsCourseMatch[] {
  // Check PCM average if subject breakdown is present
  const findMark = (keyword: string) =>
    subjects.find((s) => s.name.toLowerCase().includes(keyword));

  const phy = findMark('physics');
  const chem = findMark('chem');
  const math = findMark('math');
  const pcmSubjects = [phy, chem, math].filter((x): x is SubjectMark => Boolean(x));
  const pcmPercent =
    pcmSubjects.length === 3
      ? (pcmSubjects.reduce((acc, s) => acc + (s.obtained / s.max) * 100, 0) / 3)
      : predictedPercent;

  return HITS_COURSES.map((course): HitsCourseMatch => {
    const streamSupported = course.eligibleStreams.includes(stream);
    const effectivePercent = course.requiresPcm ? Math.min(predictedPercent, pcmPercent + 6) : predictedPercent;
    const gap = Math.max(0, Number((course.minPercent - effectivePercent).toFixed(1)));

    if (!streamSupported) {
      return {
        ...course,
        status: 'Stretch Goal',
        percentGap: Math.max(gap, 5),
        eligibilityNote:
          stream === 'class12_commerce'
            ? 'Requires PCM/Science subjects in +2'
            : 'Preferred for Commerce stream',
      };
    }

    if (predictedPercent >= course.strongMatchPercent && effectivePercent >= course.minPercent) {
      return {
        ...course,
        status: 'Strong Match',
        percentGap: 0,
        eligibilityNote:
          stream === 'class10'
            ? `On track after Class 12 · ${course.entranceExam}`
            : `Strong predicted score · ${course.entranceExam}`,
      };
    }

    if (effectivePercent >= course.minPercent) {
      return {
        ...course,
        status: 'Eligible',
        percentGap: 0,
        eligibilityNote: `Meets ${course.minPercent}% HITS threshold · ${course.entranceExam}`,
      };
    }

    return {
      ...course,
      status: 'Stretch Goal',
      percentGap: gap,
      eligibilityNote: `+${gap}% needed to meet ${course.minPercent}% eligibility`,
    };
  }).sort((a, b) => {
    const rank: Record<HitsCourseMatch['status'], number> = {
      'Strong Match': 0,
      Eligible: 1,
      'Stretch Goal': 2,
    };
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    return b.strongMatchPercent - a.strongMatchPercent;
  });
}
