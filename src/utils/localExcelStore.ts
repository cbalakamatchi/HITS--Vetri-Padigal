import { STREAM_PRESETS } from '../data/streams';
import {
  AvatarId,
  EntryMode,
  PredictionReport,
  SavedMarkRecord,
  StreamId,
  StudentProfile,
  SubjectMark,
} from '../types';

const STUDENTS_KEY = 'vetri_padigal_local_students_v1';
const PREDICTIONS_KEY = 'vetri_padigal_local_predictions_v1';

interface LocalStudentRecord extends StudentProfile {
  normalizedName: string;
  passwordSalt: string;
  passwordDigest: string;
}

interface LocalPredictionRecord extends SavedMarkRecord {
  studentId: string;
}

function getStepName(percent: number): string {
  if (percent >= 94) return 'Centum Summit';
  if (percent >= 85) return 'Honours Crest';
  if (percent >= 75) return 'Distinction Climber';
  if (percent >= 60) return 'Rising Scholar';
  return 'Foundation Builder';
}

function getStepIndex(percent: number): number {
  if (percent >= 94) return 4;
  if (percent >= 85) return 3;
  if (percent >= 75) return 2;
  if (percent >= 60) return 1;
  return 0;
}

async function digestPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest if WebCrypto subtle is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function randomHex(bytes = 8): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(16).slice(2, 2 + bytes * 2);
}

function readLocalStudents(): LocalStudentRecord[] {
  try {
    const raw = localStorage.getItem(STUDENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStudents(rows: LocalStudentRecord[]) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(rows));
}

function readLocalPredictions(): LocalPredictionRecord[] {
  try {
    const raw = localStorage.getItem(PREDICTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPredictions(rows: LocalPredictionRecord[]) {
  localStorage.setItem(PREDICTIONS_KEY, JSON.stringify(rows));
}

function getHistoryForStudent(studentId: string): SavedMarkRecord[] {
  return readLocalPredictions()
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ studentId: _sid, ...rest }) => rest);
}

export async function localRegisterStudent(params: {
  studentName: string;
  password: string;
  stream: StreamId;
  avatarId: AvatarId;
}): Promise<{
  ok: boolean;
  error?: string;
  token?: string;
  student?: StudentProfile;
  history?: SavedMarkRecord[];
}> {
  const cleanName = params.studentName.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Student name must be at least 2 characters.' };
  }
  if (params.password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const normalizedName = cleanName.toLowerCase();
  const existing = readLocalStudents();
  if (existing.some((s) => s.normalizedName === normalizedName)) {
    return {
      ok: false,
      error: 'This student name is already registered. Switch to Sign In to log in.',
    };
  }

  const now = new Date().toISOString();
  const studentId = `VP26-${randomHex(3).toUpperCase()}`;
  const passwordSalt = randomHex(12);
  const passwordDigest = await digestPassword(params.password, passwordSalt);

  const record: LocalStudentRecord = {
    studentId,
    studentName: cleanName,
    normalizedName,
    passwordSalt,
    passwordDigest,
    stream: params.stream,
    avatarId: params.avatarId,
    createdAt: now,
    lastLoginAt: now,
  };

  writeLocalStudents([...existing, record]);

  const student: StudentProfile = {
    studentId: record.studentId,
    studentName: record.studentName,
    stream: record.stream,
    avatarId: record.avatarId,
    createdAt: record.createdAt,
    lastLoginAt: record.lastLoginAt,
  };

  return {
    ok: true,
    token: `local:${studentId}`,
    student,
    history: [],
  };
}

export async function localLoginStudent(params: {
  studentName: string;
  password: string;
  avatarId?: AvatarId;
}): Promise<{
  ok: boolean;
  error?: string;
  token?: string;
  student?: StudentProfile;
  history?: SavedMarkRecord[];
}> {
  const cleanName = params.studentName.trim();
  if (!cleanName || !params.password) {
    return { ok: false, error: 'Enter both student name and password.' };
  }

  const normalizedName = cleanName.toLowerCase();
  const students = readLocalStudents();
  const idx = students.findIndex((s) => s.normalizedName === normalizedName);
  if (idx === -1) {
    return {
      ok: false,
      error: 'No student found with that name. Use New Student to register.',
    };
  }

  const target = students[idx];
  const candidateDigest = await digestPassword(params.password, target.passwordSalt);
  if (candidateDigest !== target.passwordDigest) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const now = new Date().toISOString();
  const nextAvatar = params.avatarId || target.avatarId;
  const updated: LocalStudentRecord = {
    ...target,
    lastLoginAt: now,
    avatarId: nextAvatar,
  };
  students[idx] = updated;
  writeLocalStudents(students);

  const student: StudentProfile = {
    studentId: updated.studentId,
    studentName: updated.studentName,
    stream: updated.stream,
    avatarId: updated.avatarId,
    createdAt: updated.createdAt,
    lastLoginAt: updated.lastLoginAt,
  };

  return {
    ok: true,
    token: `local:${updated.studentId}`,
    student,
    history: getHistoryForStudent(updated.studentId),
  };
}

export function localUpdateAvatar(studentId: string, avatarId: AvatarId) {
  const students = readLocalStudents();
  const idx = students.findIndex((s) => s.studentId === studentId);
  if (idx !== -1) {
    students[idx] = { ...students[idx], avatarId };
    writeLocalStudents(students);
  }
}

export function localBuildAndSavePrediction(params: {
  student: StudentProfile | null;
  entryMode: EntryMode;
  stream: StreamId;
  subjects: SubjectMark[];
  wholeObtained: number;
  wholeMax: number;
  studyHoursBoost: number;
  practiceFrequency: 'biweekly' | 'weekly' | 'daily';
}): { report: PredictionReport; history: SavedMarkRecord[] } {
  const practiceMultiplier =
    params.practiceFrequency === 'daily'
      ? 1.35
      : params.practiceFrequency === 'weekly'
      ? 1.1
      : 0.9;

  let previousTotal = 0;
  let previousMax = 100;
  let subjectPredictions: PredictionReport['subjectPredictions'] = [];

  if (params.entryMode === 'subject') {
    previousTotal = params.subjects.reduce((sum, s) => sum + s.obtained, 0);
    previousMax = params.subjects.reduce((sum, s) => sum + s.max, 0) || 100;
    subjectPredictions = params.subjects.map((sub) => {
      const headroom = Math.max(0, sub.max - sub.obtained);
      const lift = Math.min(
        headroom,
        Math.round(headroom * (0.14 + params.studyHoursBoost * 0.045) * practiceMultiplier)
      );
      const predicted = Math.min(sub.max, sub.obtained + lift);
      const pct = sub.max > 0 ? (sub.obtained / sub.max) * 100 : 0;
      const priority: 'focus' | 'steady' | 'excel' =
        pct < 70 ? 'focus' : pct < 88 ? 'steady' : 'excel';
      const tip =
        priority === 'focus'
          ? `Prioritise daily 30-minute solved examples in ${sub.name} to recover foundational marks.`
          : priority === 'steady'
          ? `Solve 2 timed previous-year papers in ${sub.name} to push past 90%.`
          : `Maintain precision and step-marking checks in ${sub.name} for centum range.`;
      return {
        name: sub.name,
        previous: sub.obtained,
        max: sub.max,
        predicted,
        gain: predicted - sub.obtained,
        priority,
        tip,
      };
    });
  } else {
    previousMax = Math.max(1, params.wholeMax);
    previousTotal = Math.min(previousMax, Math.max(0, params.wholeObtained));
    const headroom = previousMax - previousTotal;
    const lift = Math.min(
      headroom,
      Math.round(headroom * (0.14 + params.studyHoursBoost * 0.045) * practiceMultiplier)
    );
    const predicted = Math.min(previousMax, previousTotal + lift);
    const pct = (previousTotal / previousMax) * 100;
    const priority: 'focus' | 'steady' | 'excel' =
      pct < 70 ? 'focus' : pct < 88 ? 'steady' : 'excel';
    subjectPredictions = [
      {
        name: 'Overall Exam Aggregate',
        previous: previousTotal,
        max: previousMax,
        predicted,
        gain: predicted - previousTotal,
        priority,
        tip: 'Split weekly mock revisions across your highest-weight chapters and review every lost mark.',
      },
    ];
  }

  const predictedTotal = subjectPredictions.reduce((sum, s) => sum + s.predicted, 0);
  const previousPercent = Number(((previousTotal / previousMax) * 100).toFixed(1));
  const predictedPercent = Number(((predictedTotal / previousMax) * 100).toFixed(1));
  const safeTotal = Math.round(previousTotal + (predictedTotal - previousTotal) * 0.55);
  const optimisticTotal = Math.min(
    previousMax,
    Math.round(predictedTotal + (previousMax - predictedTotal) * 0.25)
  );
  const deltaMarks = predictedTotal - previousTotal;
  const now = new Date().toISOString();
  const recordId = `RUN-${randomHex(3).toUpperCase()}`;

  const unlockedPathways = STREAM_PRESETS[params.stream].pathways.map((p) => {
    const diff = p.cutoffPercent - predictedPercent;
    const status: 'Unlocked' | 'Within Reach' | 'Stretch Goal' =
      diff <= 0 ? 'Unlocked' : diff <= 8 ? 'Within Reach' : 'Stretch Goal';
    return { ...p, status };
  });

  const sortedFocus = [...subjectPredictions].sort(
    (a, b) => a.previous / a.max - b.previous / b.max
  );
  const weakest = sortedFocus[0]?.name || 'Core Subject';

  const report: PredictionReport = {
    recordId,
    entryMode: params.entryMode,
    stream: params.stream,
    previousTotal,
    previousMax,
    previousPercent,
    predictedTotal,
    predictedMax: previousMax,
    predictedPercent,
    safeTotal,
    optimisticTotal,
    deltaMarks,
    currentStepIndex: getStepIndex(previousPercent),
    predictedStepIndex: getStepIndex(predictedPercent),
    subjectPredictions,
    unlockedPathways,
    coachSummary: `Quantitative projection completed: adding +${params.studyHoursBoost} hr/day with ${params.practiceFrequency} mock tests moves you from ${previousPercent}% to ${predictedPercent}% (${getStepName(predictedPercent)}). Focus extra revision on ${weakest}.`,
    actionPlan: [
      {
        title: `Daily Focus Block on ${weakest}`,
        target: `${params.studyHoursBoost} hr/day targeted drills`,
        impact: `+${Math.max(4, Math.round(deltaMarks * 0.4))} marks potential`,
      },
      {
        title: 'Timed Previous-Year Papers',
        target: `${params.practiceFrequency === 'daily' ? 'Daily' : params.practiceFrequency === 'weekly' ? 'Weekly' : 'Bi-weekly'} full mock review`,
        impact: 'Eliminates careless & time-pressure errors',
      },
      {
        title: 'Formula & Mistake Notebook',
        target: '15-minute night recap before sleep',
        impact: 'Locks in long-term retention for Board exams',
      },
    ],
    vetriMantra: 'Consistent small daily climbs turn today’s target into tomorrow’s rank.',
    createdAt: now,
  };

  let history: SavedMarkRecord[] = [];
  if (params.student) {
    const all = readLocalPredictions();
    const newRow: LocalPredictionRecord = {
      recordId,
      studentId: params.student.studentId,
      studentName: params.student.studentName,
      entryMode: params.entryMode,
      stream: params.stream,
      previousTotal,
      previousMax,
      predictedTotal,
      predictedMax: previousMax,
      predictedPercent,
      stepName: getStepName(predictedPercent),
      subjectsJson: JSON.stringify(subjectPredictions),
      createdAt: now,
    };
    writeLocalPredictions([newRow, ...all]);
    history = getHistoryForStudent(params.student.studentId);
  }

  return { report, history };
}

// --- Pure client-side ISO-29500 .xlsx generator (no external polyfills) ---

function escapeXml(value: string): string {
  return value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnLetter(colIndex: number): string {
  let n = colIndex + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function buildWorksheetXml(rows: Array<Array<string | number>>): string {
  const rowXml = rows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const styleAttr = rIdx === 0 ? ' s="1"' : '';
      const cellsXml = cells
        .map((val, cIdx) => {
          const ref = `${columnLetter(cIdx)}${rowNum}`;
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}"${styleAttr} t="n"><v>${val}</v></c>`;
          }
          const safe = escapeXml(String(val ?? ''));
          return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${safe}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${rowXml}</sheetData>` +
    '</worksheet>'
  );
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBytes(files: Array<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + endRecord.length;
  const out = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of [...localParts, ...centralParts, endRecord]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

export function generateClientXlsxBlob(
  student: StudentProfile,
  history: SavedMarkRecord[]
): Blob {
  const profileRows: Array<Array<string | number>> = [
    [
      'Student ID',
      'Student Name',
      'Academic Stream',
      'Registered Date',
      'Last Login Date',
      'Exported At',
    ],
    [
      student.studentId,
      student.studentName,
      student.stream,
      student.createdAt || '',
      student.lastLoginAt || '',
      new Date().toISOString(),
    ],
  ];

  const predictionRows: Array<Array<string | number>> = [
    [
      'Record ID',
      'Entry Mode',
      'Previous Total',
      'Previous Max',
      'Predicted Total',
      'Predicted Max',
      'Predicted %',
      'Victory Step',
      'Saved At',
    ],
    ...history.map((item) => [
      item.recordId,
      item.entryMode,
      item.previousTotal,
      item.previousMax,
      item.predictedTotal,
      item.predictedMax,
      item.predictedPercent,
      item.stepName,
      item.createdAt,
    ]),
  ];

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    '<sheet name="Student Profile" sheetId="1" r:id="rId1"/>' +
    '<sheet name="Mark Predictions" sheetId="2" r:id="rId2"/>' +
    '</sheets>' +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="1"><fill><patternFill patternType="none"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '</cellXfs>' +
    '</styleSheet>';

  const zipBytes = buildZipBytes([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: buildWorksheetXml(profileRows) },
    { name: 'xl/worksheets/sheet2.xml', content: buildWorksheetXml(predictionRows) },
  ]);

  const buffer = zipBytes.buffer.slice(
    zipBytes.byteOffset,
    zipBytes.byteOffset + zipBytes.byteLength
  ) as ArrayBuffer;
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
