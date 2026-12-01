import crypto from 'crypto';
import dotenv from 'dotenv';
import ExcelJS from 'exceljs';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const EXCEL_PATH = path.resolve(DATA_DIR, 'vetri_padigal_students.xlsx');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type StreamId = 'class10' | 'class12_biomaths' | 'class12_cs' | 'class12_commerce';
type AvatarId =
  | 'tech_coder'
  | 'science_explorer'
  | 'math_strategist'
  | 'arts_scholar'
  | 'captain_achiever';
type EntryMode = 'subject' | 'whole';

interface StudentRow {
  studentId: string;
  studentName: string;
  normalizedName: string;
  passwordHash: string;
  stream: StreamId;
  createdAt: string;
  lastLoginAt: string;
  avatarId: AvatarId;
}

interface PredictionRow {
  recordId: string;
  studentId: string;
  studentName: string;
  entryMode: EntryMode;
  stream: StreamId;
  previousTotal: number;
  previousMax: number;
  predictedTotal: number;
  predictedMax: number;
  predictedPercent: number;
  stepName: string;
  subjectsJson: string;
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  student?: {
    studentId: string;
    studentName: string;
    stream: StreamId;
  };
}

const VALID_STREAMS = new Set<StreamId>([
  'class10',
  'class12_biomaths',
  'class12_cs',
  'class12_commerce',
]);

const VALID_AVATARS = new Set<AvatarId>([
  'tech_coder',
  'science_explorer',
  'math_strategist',
  'arts_scholar',
  'captain_achiever',
]);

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

// Serialized async lock for safe Excel workbook read/write access
let workbookLock: Promise<void> = Promise.resolve();
function withWorkbookLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = workbookLock.then(fn, fn);
  workbookLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function ensureWorkbookExists(): Promise<ExcelJS.Workbook> {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const workbook = new ExcelJS.Workbook();
  if (fs.existsSync(EXCEL_PATH)) {
    await workbook.xlsx.readFile(EXCEL_PATH);
  }

  let studentsSheet = workbook.getWorksheet('Students');
  if (!studentsSheet) {
    studentsSheet = workbook.addWorksheet('Students');
    studentsSheet.columns = [
      { header: 'studentId', key: 'studentId', width: 22 },
      { header: 'studentName', key: 'studentName', width: 26 },
      { header: 'normalizedName', key: 'normalizedName', width: 26 },
      { header: 'passwordHash', key: 'passwordHash', width: 68 },
      { header: 'stream', key: 'stream', width: 20 },
      { header: 'createdAt', key: 'createdAt', width: 26 },
      { header: 'lastLoginAt', key: 'lastLoginAt', width: 26 },
      { header: 'avatarId', key: 'avatarId', width: 22 },
    ];
    studentsSheet.getRow(1).font = { bold: true };
  }

  let predictionsSheet = workbook.getWorksheet('Predictions');
  if (!predictionsSheet) {
    predictionsSheet = workbook.addWorksheet('Predictions');
    predictionsSheet.columns = [
      { header: 'recordId', key: 'recordId', width: 22 },
      { header: 'studentId', key: 'studentId', width: 22 },
      { header: 'studentName', key: 'studentName', width: 26 },
      { header: 'entryMode', key: 'entryMode', width: 14 },
      { header: 'stream', key: 'stream', width: 20 },
      { header: 'previousTotal', key: 'previousTotal', width: 15 },
      { header: 'previousMax', key: 'previousMax', width: 15 },
      { header: 'predictedTotal', key: 'predictedTotal', width: 15 },
      { header: 'predictedMax', key: 'predictedMax', width: 15 },
      { header: 'predictedPercent', key: 'predictedPercent', width: 17 },
      { header: 'stepName', key: 'stepName', width: 22 },
      { header: 'subjectsJson', key: 'subjectsJson', width: 48 },
      { header: 'createdAt', key: 'createdAt', width: 26 },
    ];
    predictionsSheet.getRow(1).font = { bold: true };
  }

  if (!fs.existsSync(EXCEL_PATH)) {
    await workbook.xlsx.writeFile(EXCEL_PATH);
  }

  return workbook;
}

function cellText(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && 'text' in val && typeof val.text === 'string') {
    return val.text;
  }
  return String(val);
}

function readStudentsFromWorkbook(workbook: ExcelJS.Workbook): StudentRow[] {
  const sheet = workbook.getWorksheet('Students');
  if (!sheet) return [];
  const rows: StudentRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const studentId = cellText(row.getCell(1).value).trim();
    const studentName = cellText(row.getCell(2).value).trim();
    const normalizedName = cellText(row.getCell(3).value).trim();
    const passwordHash = cellText(row.getCell(4).value).trim();
    const streamRaw = cellText(row.getCell(5).value).trim() as StreamId;
    const createdAt = cellText(row.getCell(6).value).trim();
    const lastLoginAt = cellText(row.getCell(7).value).trim();
    const avatarRaw = cellText(row.getCell(8).value).trim() as AvatarId;

    if (studentId && studentName && passwordHash) {
      rows.push({
        studentId,
        studentName,
        normalizedName: normalizedName || studentName.toLowerCase(),
        passwordHash,
        stream: VALID_STREAMS.has(streamRaw) ? streamRaw : 'class12_cs',
        createdAt,
        lastLoginAt,
        avatarId: VALID_AVATARS.has(avatarRaw) ? avatarRaw : 'captain_achiever',
      });
    }
  });
  return rows;
}

function readPredictionsForStudent(
  workbook: ExcelJS.Workbook,
  studentId: string
): PredictionRow[] {
  const sheet = workbook.getWorksheet('Predictions');
  if (!sheet) return [];
  const rows: PredictionRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const rowStudentId = cellText(row.getCell(2).value).trim();
    if (rowStudentId !== studentId) return;

    const streamRaw = cellText(row.getCell(5).value).trim() as StreamId;
    const entryModeRaw = cellText(row.getCell(4).value).trim() as EntryMode;

    rows.push({
      recordId: cellText(row.getCell(1).value).trim(),
      studentId: rowStudentId,
      studentName: cellText(row.getCell(3).value).trim(),
      entryMode: entryModeRaw === 'whole' ? 'whole' : 'subject',
      stream: VALID_STREAMS.has(streamRaw) ? streamRaw : 'class12_cs',
      previousTotal: Number(row.getCell(6).value) || 0,
      previousMax: Number(row.getCell(7).value) || 100,
      predictedTotal: Number(row.getCell(8).value) || 0,
      predictedMax: Number(row.getCell(9).value) || 100,
      predictedPercent: Number(row.getCell(10).value) || 0,
      stepName: cellText(row.getCell(11).value).trim(),
      subjectsJson: cellText(row.getCell(12).value).trim(),
      createdAt: cellText(row.getCell(13).value).trim(),
    });
  });
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function signToken(payload: { studentId: string; studentName: string; stream: StreamId }): string {
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): {
  studentId: string;
  studentName: string;
  stream: StreamId;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  try {
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.studentId || !decoded.studentName) return null;
    return {
      studentId: String(decoded.studentId),
      studentName: String(decoded.studentName),
      stream: VALID_STREAMS.has(decoded.stream) ? decoded.stream : 'class12_cs',
    };
  } catch {
    return null;
  }
}

function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) {
      req.student = verified;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in with your student name and password first.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }
  req.student = verified;
  next();
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('ECONNRESET');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : '';
  if (raw.includes('high demand') || raw.includes('UNAVAILABLE') || raw.includes('"code":503')) {
    return 'Gemini AI is experiencing temporary high demand right now. Please try again in a few seconds.';
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return 'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('"code":429')) {
    return 'Gemini AI rate limit reached. Please wait a moment and try again.';
  }
  return raw ? `${fallback}: ${raw}` : fallback;
}

async function startServer() {
  await withWorkbookLock(() => ensureWorkbookExists());

  const app = express();
  app.use(express.json({ limit: '3mb' }));

  const allowedOrigins = new Set(
    [
      'https://cbalakamatchi.github.io',
      ...(process.env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ]
  );

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use((req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode === 404) {
        console.warn(`[404] ${req.method} ${req.originalUrl}`);
      }
    });
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Vetri Padigal 26' });
  });

  // Prevent browser /favicon.ico and /apple-touch-icon*.png 404 probes
  app.get(['/favicon.ico', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'], (_req, res) => {
    const svgPath = path.resolve(process.cwd(), 'public', 'favicon.svg');
    if (fs.existsSync(svgPath)) {
      res.type('image/svg+xml').sendFile(svgPath);
      return;
    }
    res.status(204).end();
  });

  const LOGO_PATH = path.resolve(DATA_DIR, 'college_logo.json');

  // Retrieve custom college logo if uploaded
  app.get('/api/college-logo', (_req, res) => {
    try {
      if (!fs.existsSync(LOGO_PATH)) {
        res.json({ logoDataUrl: null });
        return;
      }
      const raw = fs.readFileSync(LOGO_PATH, 'utf8');
      const parsed = JSON.parse(raw) as { logoDataUrl?: string };
      res.json({ logoDataUrl: parsed.logoDataUrl || null });
    } catch {
      res.json({ logoDataUrl: null });
    }
  });

  // Upload custom college logo (PNG/JPEG/WebP only)
  app.post('/api/college-logo', (req, res) => {
    try {
      const logoDataUrl =
        typeof req.body?.logoDataUrl === 'string' ? req.body.logoDataUrl.trim() : '';
      const validPrefix =
        logoDataUrl.startsWith('data:image/png;base64,') ||
        logoDataUrl.startsWith('data:image/jpeg;base64,') ||
        logoDataUrl.startsWith('data:image/webp;base64,');

      if (!validPrefix || logoDataUrl.length > 2_800_000) {
        res.status(400).json({
          error: 'Please upload a valid PNG, JPG, or WebP logo image under 2 MB.',
        });
        return;
      }

      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(
        LOGO_PATH,
        JSON.stringify({ logoDataUrl, updatedAt: new Date().toISOString() }),
        'utf8'
      );
      res.json({ logoDataUrl });
    } catch (err) {
      console.error('Logo save error:', err);
      res.status(500).json({ error: 'Unable to save college logo.' });
    }
  });

  // Reset custom college logo
  app.delete('/api/college-logo', (_req, res) => {
    try {
      if (fs.existsSync(LOGO_PATH)) {
        fs.unlinkSync(LOGO_PATH);
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to reset college logo.' });
    }
  });

  // Register a new student in Excel
  app.post('/api/auth/register', async (req, res) => {
    try {
      const rawName = typeof req.body?.studentName === 'string' ? req.body.studentName.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const streamRaw = typeof req.body?.stream === 'string' ? req.body.stream.trim() : 'class12_cs';
      const avatarRaw = typeof req.body?.avatarId === 'string' ? req.body.avatarId.trim() : 'captain_achiever';

      if (rawName.length < 2 || rawName.length > 60) {
        res.status(400).json({ error: 'Student name must be between 2 and 60 characters.' });
        return;
      }
      if (password.length < 4 || password.length > 100) {
        res.status(400).json({ error: 'Password must be at least 4 characters long.' });
        return;
      }

      const stream: StreamId = VALID_STREAMS.has(streamRaw as StreamId)
        ? (streamRaw as StreamId)
        : 'class12_cs';
      const avatarId: AvatarId = VALID_AVATARS.has(avatarRaw as AvatarId)
        ? (avatarRaw as AvatarId)
        : 'captain_achiever';
      const normalizedName = rawName.toLowerCase();

      const result = await withWorkbookLock(async () => {
        const workbook = await ensureWorkbookExists();
        const students = readStudentsFromWorkbook(workbook);
        const existing = students.find((s) => s.normalizedName === normalizedName);
        if (existing) {
          return { conflict: true as const };
        }

        const now = new Date().toISOString();
        const studentId = `VP26-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const passwordHash = hashPassword(password);

        const sheet = workbook.getWorksheet('Students')!;
        sheet.addRow([
          studentId,
          rawName,
          normalizedName,
          passwordHash,
          stream,
          now,
          now,
          avatarId,
        ]);
        await workbook.xlsx.writeFile(EXCEL_PATH);

        return {
          conflict: false as const,
          student: {
            studentId,
            studentName: rawName,
            stream,
            avatarId,
            createdAt: now,
            lastLoginAt: now,
          },
        };
      });

      if (result.conflict) {
        res.status(409).json({
          error: 'This student name is already registered in Excel. Switch to Sign In to log in.',
        });
        return;
      }

      const token = signToken({
        studentId: result.student.studentId,
        studentName: result.student.studentName,
        stream: result.student.stream,
      });

      res.status(201).json({
        token,
        student: result.student,
        history: [],
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to save student registration to Excel.' });
    }
  });

  // Login an existing student verified against Excel
  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawName = typeof req.body?.studentName === 'string' ? req.body.studentName.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const chosenAvatarRaw = typeof req.body?.avatarId === 'string' ? req.body.avatarId.trim() : '';

      if (!rawName || !password) {
        res.status(400).json({ error: 'Enter both student name and password.' });
        return;
      }

      const normalizedName = rawName.toLowerCase();

      const result = await withWorkbookLock(async () => {
        const workbook = await ensureWorkbookExists();
        const students = readStudentsFromWorkbook(workbook);
        const found = students.find((s) => s.normalizedName === normalizedName);
        if (!found) {
          return { status: 'not_found' as const };
        }
        if (!verifyPassword(password, found.passwordHash)) {
          return { status: 'invalid_password' as const };
        }

        const nextAvatar: AvatarId = VALID_AVATARS.has(chosenAvatarRaw as AvatarId)
          ? (chosenAvatarRaw as AvatarId)
          : found.avatarId;

        const now = new Date().toISOString();
        const sheet = workbook.getWorksheet('Students')!;
        sheet.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          if (cellText(row.getCell(1).value).trim() === found.studentId) {
            row.getCell(7).value = now;
            row.getCell(8).value = nextAvatar;
          }
        });
        await workbook.xlsx.writeFile(EXCEL_PATH);

        const history = readPredictionsForStudent(workbook, found.studentId);
        return {
          status: 'ok' as const,
          student: {
            studentId: found.studentId,
            studentName: found.studentName,
            stream: found.stream,
            avatarId: nextAvatar,
            createdAt: found.createdAt,
            lastLoginAt: now,
          },
          history,
        };
      });

      if (result.status === 'not_found') {
        res.status(401).json({
          error: 'No student found with that name. Use New Student to register in Excel.',
        });
        return;
      }
      if (result.status === 'invalid_password') {
        res.status(401).json({ error: 'Incorrect password. Please try again.' });
        return;
      }

      const token = signToken({
        studentId: result.student.studentId,
        studentName: result.student.studentName,
        stream: result.student.stream,
      });

      res.json({
        token,
        student: result.student,
        history: result.history,
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to verify student credentials from Excel.' });
    }
  });

  // Get authenticated student profile + Excel prediction history
  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const studentId = req.student!.studentId;
      const data = await withWorkbookLock(async () => {
        const workbook = await ensureWorkbookExists();
        const students = readStudentsFromWorkbook(workbook);
        const found = students.find((s) => s.studentId === studentId);
        if (!found) return null;
        const history = readPredictionsForStudent(workbook, studentId);
        return {
          student: {
            studentId: found.studentId,
            studentName: found.studentName,
            stream: found.stream,
            avatarId: found.avatarId,
            createdAt: found.createdAt,
            lastLoginAt: found.lastLoginAt,
          },
          history,
        };
      });

      if (!data) {
        res.status(404).json({ error: 'Student account not found.' });
        return;
      }
      res.json(data);
    } catch (err) {
      console.error('Auth me error:', err);
      res.status(500).json({ error: 'Failed to load student Excel profile.' });
    }
  });

  // Update character avatar for authenticated student in Excel
  app.patch('/api/auth/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const avatarRaw = typeof req.body?.avatarId === 'string' ? req.body.avatarId.trim() : '';
      if (!VALID_AVATARS.has(avatarRaw as AvatarId)) {
        res.status(400).json({ error: 'Please select a valid student character.' });
        return;
      }
      const nextAvatar = avatarRaw as AvatarId;
      const studentId = req.student!.studentId;

      await withWorkbookLock(async () => {
        const workbook = await ensureWorkbookExists();
        const sheet = workbook.getWorksheet('Students')!;
        sheet.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          if (cellText(row.getCell(1).value).trim() === studentId) {
            row.getCell(8).value = nextAvatar;
          }
        });
        await workbook.xlsx.writeFile(EXCEL_PATH);
      });

      res.json({ avatarId: nextAvatar });
    } catch (err) {
      console.error('Avatar update error:', err);
      res.status(500).json({ error: 'Failed to update character profile in Excel.' });
    }
  });

  // Export authenticated student's own personal Excel progress workbook
  app.get('/api/export-excel', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const studentId = req.student!.studentId;
      const studentName = req.student!.studentName;

      const buffer = await withWorkbookLock(async () => {
        const workbook = await ensureWorkbookExists();
        const students = readStudentsFromWorkbook(workbook);
        const studentRecord = students.find((s) => s.studentId === studentId);
        const history = readPredictionsForStudent(workbook, studentId);

        const personalBook = new ExcelJS.Workbook();
        personalBook.creator = 'Vetri Padigal 26';
        const infoSheet = personalBook.addWorksheet('Student Profile');
        infoSheet.columns = [
          { header: 'Student ID', key: 'studentId', width: 22 },
          { header: 'Student Name', key: 'studentName', width: 26 },
          { header: 'Academic Stream', key: 'stream', width: 20 },
          { header: 'Registered Date', key: 'createdAt', width: 26 },
          { header: 'Last Login Date', key: 'lastLoginAt', width: 26 },
          { header: 'Exported At', key: 'exportedAt', width: 26 },
        ];
        infoSheet.getRow(1).font = { bold: true };
        infoSheet.addRow({
          studentId,
          studentName,
          stream: studentRecord?.stream || req.student!.stream,
          createdAt: studentRecord?.createdAt || '',
          lastLoginAt: studentRecord?.lastLoginAt || '',
          exportedAt: new Date().toISOString(),
        });

        const predSheet = personalBook.addWorksheet('Mark Predictions');
        predSheet.columns = [
          { header: 'Record ID', key: 'recordId', width: 20 },
          { header: 'Entry Mode', key: 'entryMode', width: 14 },
          { header: 'Previous Total', key: 'previousTotal', width: 16 },
          { header: 'Previous Max', key: 'previousMax', width: 14 },
          { header: 'Predicted Total', key: 'predictedTotal', width: 16 },
          { header: 'Predicted Max', key: 'predictedMax', width: 14 },
          { header: 'Predicted %', key: 'predictedPercent', width: 14 },
          { header: 'Victory Step', key: 'stepName', width: 22 },
          { header: 'Saved At', key: 'createdAt', width: 26 },
        ];
        predSheet.getRow(1).font = { bold: true };
        for (const item of history) {
          predSheet.addRow({
            recordId: item.recordId,
            entryMode: item.entryMode,
            previousTotal: item.previousTotal,
            previousMax: item.previousMax,
            predictedTotal: item.predictedTotal,
            predictedMax: item.predictedMax,
            predictedPercent: item.predictedPercent,
            stepName: item.stepName,
            createdAt: item.createdAt,
          });
        }

        return personalBook.xlsx.writeBuffer();
      });

      const safeFileSlug = studentName.replace(/[^a-z0-9_-]/gi, '_').toLowerCase() || 'student';
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="vetri_padigal_26_${safeFileSlug}.xlsx"`
      );
      res.send(Buffer.from(buffer));
    } catch (err) {
      console.error('Excel export error:', err);
      res.status(500).json({ error: 'Failed to export personal Excel sheet.' });
    }
  });

  // Mark prediction endpoint powered by Gemini + quantitative score modelling
  app.post('/api/predict', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const entryMode: EntryMode = req.body?.entryMode === 'whole' ? 'whole' : 'subject';
      const streamRaw = typeof req.body?.stream === 'string' ? req.body.stream : 'class12_cs';
      const stream: StreamId = VALID_STREAMS.has(streamRaw as StreamId)
        ? (streamRaw as StreamId)
        : 'class12_cs';

      const studyHoursBoost = Math.max(0, Math.min(6, Number(req.body?.studyHoursBoost) || 1));
      const practiceFrequency =
        req.body?.practiceFrequency === 'daily' || req.body?.practiceFrequency === 'biweekly'
          ? req.body.practiceFrequency
          : 'weekly';

      let previousTotal = 0;
      let previousMax = 0;
      let subjectsInput: Array<{ name: string; obtained: number; max: number }> = [];

      if (entryMode === 'subject') {
        const rawSubjects = Array.isArray(req.body?.subjects) ? req.body.subjects : [];
        if (rawSubjects.length === 0 || rawSubjects.length > 10) {
          res.status(400).json({ error: 'Please provide between 1 and 10 subjects.' });
          return;
        }
        for (const item of rawSubjects) {
          const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 40) : '';
          const obtained = Number(item?.obtained);
          const max = Number(item?.max);
          if (
            !name ||
            !Number.isFinite(obtained) ||
            !Number.isFinite(max) ||
            max <= 0 ||
            obtained < 0 ||
            obtained > max
          ) {
            res.status(400).json({
              error: `Invalid mark entered for "${name || 'Subject'}". Obtained marks must be between 0 and max marks.`,
            });
            return;
          }
          subjectsInput.push({ name, obtained: Math.round(obtained), max: Math.round(max) });
          previousTotal += Math.round(obtained);
          previousMax += Math.round(max);
        }
      } else {
        const wholeObtained = Number(req.body?.wholeObtained);
        const wholeMax = Number(req.body?.wholeMax);
        if (
          !Number.isFinite(wholeObtained) ||
          !Number.isFinite(wholeMax) ||
          wholeMax <= 0 ||
          wholeObtained < 0 ||
          wholeObtained > wholeMax
        ) {
          res.status(400).json({
            error: 'Please enter valid whole marks (0 up to maximum total marks).',
          });
          return;
        }
        previousTotal = Math.round(wholeObtained);
        previousMax = Math.round(wholeMax);
        subjectsInput = [
          {
            name: 'Overall Exam Aggregate',
            obtained: previousTotal,
            max: previousMax,
          },
        ];
      }

      const previousPercent = Number(((previousTotal / previousMax) * 100).toFixed(1));
      const practiceMultiplier =
        practiceFrequency === 'daily' ? 1.35 : practiceFrequency === 'weekly' ? 1.1 : 0.9;

      // Quantitative headroom model
      const computedSubjects = subjectsInput.map((sub) => {
        const pct = (sub.obtained / sub.max) * 100;
        const headroom = sub.max - sub.obtained;
        const rawLift = headroom * (0.14 + studyHoursBoost * 0.045) * practiceMultiplier;
        const boundedLift = Math.max(0, Math.min(headroom, Math.round(rawLift)));
        const predicted = Math.min(sub.max, sub.obtained + boundedLift);
        const priority: 'focus' | 'steady' | 'excel' =
          pct < 72 ? 'focus' : pct < 88 ? 'steady' : 'excel';
        return {
          name: sub.name,
          previous: sub.obtained,
          max: sub.max,
          predicted,
          gain: predicted - sub.obtained,
          priority,
        };
      });

      const computedPredictedTotal = computedSubjects.reduce((acc, s) => acc + s.predicted, 0);
      const predictedPercent = Number(((computedPredictedTotal / previousMax) * 100).toFixed(1));
      const safeTotal = Math.max(
        previousTotal,
        Math.round(previousTotal + (computedPredictedTotal - previousTotal) * 0.55)
      );
      const optimisticTotal = Math.min(
        previousMax,
        Math.round(computedPredictedTotal + (previousMax - computedPredictedTotal) * 0.25)
      );

      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets to generate AI coaching predictions.',
        });
        return;
      }

      const studentLabel = req.student?.studentName || 'Student';
      const prompt = `You are an encouraging academic mentor for "Vetri Padigal ’26", a school student achievement initiative.
Analyze this student's exam performance and provide an inspiring, practical prediction blueprint.

Student: ${studentLabel}
Stream: ${stream}
Entry Mode: ${entryMode}
Previous Exam Total: ${previousTotal} / ${previousMax} (${previousPercent}%)
Quantitative Projected Total: ${computedPredictedTotal} / ${previousMax} (${predictedPercent}%)
Extra Study Effort: +${studyHoursBoost} hrs/day, Practice Tests: ${practiceFrequency}

Subjects Breakdown:
${computedSubjects
  .map(
    (s) =>
      `- ${s.name}: Previous ${s.previous}/${s.max}, Projected ${s.predicted}/${s.max} (+${s.gain}), Priority: ${s.priority}`
  )
  .join('\n')}

Provide:
1. A warm, energizing 2-sentence coachSummary addressed directly to the student.
2. One concise, actionable study tip for each subject listed above (matching the exact subject names).
3. Exactly 3 concrete actionPlan steps with target and impact.
4. A short, memorable 1-sentence vetriMantra (motivational slogan related to climbing steps to victory).`;

      const aiResponse = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                coachSummary: { type: Type.STRING },
                subjectTips: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      subjectName: { type: Type.STRING },
                      tip: { type: Type.STRING },
                    },
                    required: ['subjectName', 'tip'],
                  },
                },
                actionPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      target: { type: Type.STRING },
                      impact: { type: Type.STRING },
                    },
                    required: ['title', 'target', 'impact'],
                  },
                },
                vetriMantra: { type: Type.STRING },
              },
              required: ['coachSummary', 'subjectTips', 'actionPlan', 'vetriMantra'],
            },
          },
        })
      );

      const parsed = JSON.parse((aiResponse.text ?? '{}').trim()) as {
        coachSummary?: string;
        subjectTips?: Array<{ subjectName: string; tip: string }>;
        actionPlan?: Array<{ title: string; target: string; impact: string }>;
        vetriMantra?: string;
      };

      const subjectPredictions = computedSubjects.map((sub, idx) => {
        const matched =
          parsed.subjectTips?.find(
            (t) => t.subjectName.toLowerCase().trim() === sub.name.toLowerCase().trim()
          ) || parsed.subjectTips?.[idx];
        return {
          ...sub,
          tip:
            matched?.tip ||
            `Focus 30 extra minutes daily on past-paper problems in ${sub.name}.`,
        };
      });

      const createdAt = new Date().toISOString();
      let recordId: string | undefined;

      // Save to Excel if student is signed in
      if (req.student) {
        recordId = `REC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        await withWorkbookLock(async () => {
          const workbook = await ensureWorkbookExists();
          const sheet = workbook.getWorksheet('Predictions')!;
          sheet.addRow([
            recordId,
            req.student!.studentId,
            req.student!.studentName,
            entryMode,
            stream,
            previousTotal,
            previousMax,
            computedPredictedTotal,
            previousMax,
            predictedPercent,
            getStepName(predictedPercent),
            JSON.stringify(subjectPredictions),
            createdAt,
          ]);
          await workbook.xlsx.writeFile(EXCEL_PATH);
        });
      }

      res.json({
        recordId,
        entryMode,
        stream,
        previousTotal,
        previousMax,
        previousPercent,
        predictedTotal: computedPredictedTotal,
        predictedMax: previousMax,
        predictedPercent,
        safeTotal,
        optimisticTotal,
        deltaMarks: computedPredictedTotal - previousTotal,
        currentStepIndex: getStepIndex(previousPercent),
        predictedStepIndex: getStepIndex(predictedPercent),
        subjectPredictions,
        coachSummary:
          parsed.coachSummary ||
          `You are currently at ${previousPercent}% and projected to reach ${predictedPercent}%. Consistent targeted revision will lock in your next Vetri step.`,
        actionPlan:
          Array.isArray(parsed.actionPlan) && parsed.actionPlan.length > 0
            ? parsed.actionPlan.slice(0, 3)
            : [
                {
                  title: 'High-Leverage Subject Drill',
                  target: 'Lowest-scoring chapter',
                  impact: '+8 to +12 marks',
                },
              ],
        vetriMantra:
          parsed.vetriMantra ||
          'Every focused hour is another step upward on your Vetri Padigal climb.',
        createdAt,
      });
    } catch (err) {
      console.error('Prediction error:', err);
      const msg = formatGeminiError(err, 'Unable to generate AI prediction');
      res.status(msg.includes('high demand') || msg.includes('rate limit') ? 429 : 500).json({ error: msg });
    }
  });

  // Vetri Buddy AI Chatbot endpoint
  app.post('/api/chat', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets to chat with Vetri Buddy.',
        });
        return;
      }

      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const userMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!userMessage) {
        res.status(400).json({ error: 'Please enter a message for Vetri Buddy.' });
        return;
      }

      const ctx = req.body?.studentContext || {};
      const studentName = req.student?.studentName || ctx.studentName || 'Student';
      const stream = req.student?.stream || ctx.stream || 'School Board';
      const prevScore = ctx.previousTotal && ctx.previousMax
        ? `${ctx.previousTotal}/${ctx.previousMax} (${ctx.previousPercent}%)`
        : 'Not entered yet';
      const predScore = ctx.predictedTotal && ctx.predictedMax
        ? `${ctx.predictedTotal}/${ctx.predictedMax} (${ctx.predictedPercent}%)`
        : 'Not predicted yet';
      const subjectsSummary = Array.isArray(ctx.subjects)
        ? ctx.subjects
            .map((s: { name?: string; obtained?: number; max?: number }) => `${s.name}: ${s.obtained}/${s.max}`)
            .join(', ')
        : '';

      const systemInstruction = `You are "Vetri Buddy", the friendly, motivating academic mentor chatbot for the "Vetri Padigal ’26" school student program hosted with Hindustan Institute of Technology and Science (HITS), Padur, Chennai.
Vetri Padigal means "Steps of Victory". Your job is to help school students understand their exam marks, improve weak subjects, build realistic study timetables, and explore eligible undergraduate programmes at Hindustan Institute of Technology and Science (HITS), such as B.Tech (Aeronautical, Aerospace, CSE with Google/IBM AI & Cyber tracks, ECE, Mechanical, Biotechnology), B.Arch (NATA), B.Sc. (AI & Data Analytics, Aviation, Biotechnology), BCA, B.Com (Accounting & FinTech), and BBA (Management / Aviation & Logistics) via HITSEEE / HITSCAT / Merit Counselling (50%+ eligibility).

Current Student Context:
- Name: ${studentName}
- Stream: ${stream}
- Previous Marks: ${prevScore}
- Predicted Marks: ${predScore}
${subjectsSummary ? `- Subject Breakdown: ${subjectsSummary}` : ''}

Style Guidelines:
- Be warm, clear, concise, and encouraging for school students (Classes 10–12).
- Use short bullet points or numbered steps when giving study tips or recommending HITS courses.
- Never overwhelm them with long essays; keep responses crisp (under 180 words unless they ask for a detailed timetable or explanation).
- Reference their actual marks and eligible HITS degrees when relevant!`;

      const chatHistory = rawMessages
        .slice(-10)
        .filter(
          (m: { role?: string; text?: string }) =>
            (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string'
        )
        .map((m: { role: string; text: string }) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: chatHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await withGeminiRetry(() => chat.sendMessage({ message: userMessage }));
      res.json({
        reply: response.text || 'Keep going! Ask me anything about your marks or study plan.',
      });
    } catch (err) {
      console.error('Chat error:', err);
      const msg = formatGeminiError(err, 'Vetri Buddy could not respond right now');
      res.status(msg.includes('high demand') || msg.includes('rate limit') ? 429 : 500).json({ error: msg });
    }
  });

  // Beat-Your-Prediction Interactive Quiz Challenge endpoint
  app.post('/api/quiz', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets to generate practice challenges.',
        });
        return;
      }

      const subject =
        typeof req.body?.subject === 'string' && req.body.subject.trim()
          ? req.body.subject.trim().slice(0, 50)
          : 'Mathematics';
      const stream = typeof req.body?.stream === 'string' ? req.body.stream : 'Class 12';

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate 3 engaging, high-school level (${stream}) multiple-choice practice questions for the subject "${subject}" to help a student boost their board exam score. Make them clear, conceptually interesting, and accurate.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
        })
      );

      const raw = JSON.parse((response.text ?? '[]').trim()) as Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;

      const questions = raw.slice(0, 3).map((q, idx) => ({
        id: `q-${Date.now()}-${idx}`,
        subject,
        question: q.question,
        options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
        correctIndex:
          typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
            ? q.correctIndex
            : 0,
        explanation: q.explanation || 'Review this core concept in your textbook notes.',
      }));

      res.json({ questions });
    } catch (err) {
      console.error('Quiz error:', err);
      const msg = formatGeminiError(err, 'Unable to generate challenge questions');
      res.status(msg.includes('high demand') || msg.includes('rate limit') ? 429 : 500).json({ error: msg });
    }
  });

  // CBSE 12th & State Board 12th Gamified Study Pack (Flashcards + Matching + Quiz)
  app.post('/api/study-pack', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to generate fresh AI syllabus sets.',
        });
        return;
      }

      const board = req.body?.board === 'stateboard' ? 'stateboard' : 'cbse';
      const boardLabel =
        board === 'cbse' ? 'CBSE Class 12 (NCERT)' : 'State Board Class 12 (SCERT)';
      const allowedSubjects = [
        'Physics',
        'Chemistry',
        'Mathematics',
        'Biology',
        'Computer Science',
      ];
      const subject = allowedSubjects.includes(req.body?.subject)
        ? String(req.body.subject)
        : 'Physics';
      const chapter =
        typeof req.body?.chapter === 'string' && req.body.chapter.trim()
          ? req.body.chapter.trim().slice(0, 100)
          : 'Core Board Exam Chapter';

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Create an engaging board-exam study gamification pack for ${boardLabel}, Subject: ${subject}, Chapter: "${chapter}".
Return strictly accurate academic content matching the ${boardLabel} syllabus:
1. Exactly 4 Flashcards (front: concept/law/formula title, back: concise 1-2 sentence explanation, hint: quick formula or memory hook).
2. Exactly 4 Matching Pairs (left: key term/formula/law, right: concise matching unit/definition/output; keep both sides short under 45 chars).
3. Exactly 4 Multiple Choice Quiz Questions (question, 4 options, correctIndex 0-3, concise step-by-step explanation).`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                flashcards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: ['front', 'back', 'hint'],
                  },
                },
                matches: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      left: { type: Type.STRING },
                      right: { type: Type.STRING },
                    },
                    required: ['left', 'right'],
                  },
                },
                quiz: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation'],
                  },
                },
              },
              required: ['flashcards', 'matches', 'quiz'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        flashcards?: Array<{ front: string; back: string; hint: string }>;
        matches?: Array<{ left: string; right: string }>;
        quiz?: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      };

      const stamp = Date.now();
      const flashcards = (parsed.flashcards || []).slice(0, 4).map((f, i) => ({
        id: `fc-${stamp}-${i}`,
        front: f.front,
        back: f.back,
        hint: f.hint,
      }));
      const matches = (parsed.matches || []).slice(0, 4).map((m, i) => ({
        id: `m-${stamp}-${i}`,
        left: m.left,
        right: m.right,
      }));
      const quiz = (parsed.quiz || []).slice(0, 4).map((q, i) => ({
        id: `q-${stamp}-${i}`,
        subject,
        question: q.question,
        options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
        correctIndex:
          typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
            ? q.correctIndex
            : 0,
        explanation: q.explanation,
      }));

      res.json({
        board,
        subject,
        chapter,
        flashcards,
        matches,
        quiz,
        source: 'ai',
      });
    } catch (err) {
      console.error('Study pack error:', err);
      const msg = formatGeminiError(err, 'Unable to generate AI syllabus pack');
      res.status(msg.includes('high demand') || msg.includes('rate limit') ? 429 : 500).json({ error: msg });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vetri Padigal ’26 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
