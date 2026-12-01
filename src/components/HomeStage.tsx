import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Lock,
  TrendingUp,
  User,
} from 'lucide-react';
import { STREAM_PRESETS } from '../data/streams';
import { SavedMarkRecord, StreamId, StudentProfile } from '../types';
import { CollegeCrestLogo } from './CollegeCrestLogo';

interface HomeStageProps {
  student: StudentProfile | null;
  history: SavedMarkRecord[];
  onAuthSuccess: (token: string, student: StudentProfile, history: SavedMarkRecord[]) => void;
  onNavigate: (tab: 'home' | 'predictor' | 'climb' | 'coach') => void;
  onDownloadExcel: () => void;
  authSectionRef?: React.RefObject<HTMLDivElement | null>;
}

export const HomeStage: React.FC<HomeStageProps> = ({
  student,
  history,
  onAuthSuccess,
  onNavigate,
  onDownloadExcel,
  authSectionRef,
}) => {
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [studentName, setStudentName] = useState('');
  const [password, setPassword] = useState('');
  const [stream, setStream] = useState<StreamId>('class12_cs');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const endpoint = authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authTab === 'register'
          ? { studentName: studentName.trim(), password, stream }
          : { studentName: studentName.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed. Please check your details.');
        return;
      }

      onAuthSuccess(data.token, data.student, data.history || []);
      setPassword('');
    } catch {
      setErrorMsg('Network error connecting to the student Excel server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* Asymmetric Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: College Logo, Program Story & Sunlit Steps Artwork */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div>
            {/* Institutional Crest + Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
              <div className="shrink-0 w-24 h-24 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2">
                <CollegeCrestLogo size={78} />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-700 font-medium">
                  Annual Student Excellence Initiative · 2026 Edition
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                  Vetri Padigal ’26
                </h1>
                <p className="text-sm text-slate-600">
                  Steps to Victory — School-to-College Academic Readiness &amp; Score Studio
                </p>
              </div>
            </div>

            {/* Program Description */}
            <div className="py-6 space-y-4">
              <p className="text-base text-slate-700 leading-relaxed max-w-[68ch]">
                <strong>Vetri Padigal ’26</strong> empowers school students to turn previous exam
                scores into a clear roadmap for final board success. Enter your past marks either
                subject-by-subject or as a whole exam total, forecast your upcoming score across
                five Victory Steps, test live improvement scenarios, and get instant guidance from
                your personal academic mentor.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>Subject &amp; Total Mark Forecasting</span>
                <span aria-hidden="true">·</span>
                <span>Interactive 5-Step Climb Simulator</span>
                <span aria-hidden="true">·</span>
                <span>Excel Student Ledger Sync</span>
              </div>
            </div>
          </div>

          {/* Campus Illustration Frame */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/9]">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/vetri_hero_aspiration_1796129803463.jpg"
                alt="Students climbing sunlit stone steps toward the Vetri Padigal ’26 Academic Pavilion"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-900 via-slate-800 to-amber-700 flex flex-col items-center justify-center p-6 text-white text-center">
                <GraduationCap className="w-10 h-10 mb-2 text-amber-300" />
                <div className="font-display text-xl font-semibold">
                  Vetri Padigal ’26 Academic Pavilion
                </div>
                <p className="text-xs text-slate-200 mt-1">
                  Every mark improved brings you one step higher.
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-4 sm:p-5 flex items-end justify-between gap-4">
              <div className="text-white">
                <div className="text-xs font-mono text-amber-300">Step 01 to Step 05</div>
                <div className="text-sm sm:text-base font-semibold">
                  Chart your climb from current exam marks to your target college cutoff.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('predictor')}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open Predictor
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Student Login / Excel Portal or Active Passport */}
        <div
          ref={authSectionRef}
          className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
        >
          {!student ? (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono text-blue-700 font-medium">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Excel Student Portal</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Student Login &amp; Registration
                </h2>
                <p className="text-sm text-slate-600">
                  Sign in or create your student pass. Your name, encrypted password, and saved mark
                  predictions are stored directly in the Vetri Padigal ’26 Excel workbook.
                </p>
              </div>

              {/* Segmented Toggle: New Student | Sign In */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  New Student
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="vp-student-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Student Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vp-student-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g., Kavya Natarajan"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vp-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vp-password"
                      type="password"
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 4 characters"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {authTab === 'register' && (
                  <div>
                    <label
                      htmlFor="vp-stream"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Class &amp; Academic Stream
                    </label>
                    <select
                      id="vp-stream"
                      value={stream}
                      onChange={(e) => setStream(e.target.value as StreamId)}
                      className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    >
                      {Object.values(STREAM_PRESETS).map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {submitting
                    ? 'Saving to Excel...'
                    : authTab === 'register'
                    ? 'Create Student Pass in Excel'
                    : 'Sign In to My Vetri Studio'}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <div className="font-medium text-slate-700">How Excel Storage Works</div>
                <p>
                  Every registration writes a verified row to the server-side{' '}
                  <span className="font-mono text-slate-700">vetri_padigal_students.xlsx</span>{' '}
                  ledger, and your mark predictions are appended automatically so you can export
                  your report sheet anytime.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs font-mono text-emerald-700 font-medium">
                      Active Excel Student Pass · {student.studentId}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mt-1">
                      Welcome, {student.studentName}
                    </h2>
                    <div className="text-sm text-slate-600 mt-0.5">
                      {STREAM_PRESETS[student.stream]?.label}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-xs text-slate-500">Saved Excel Runs</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                      {history.length}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-xs text-slate-500">Latest Predicted</div>
                    <div className="text-2xl font-bold font-mono text-blue-800 tabular-nums mt-1">
                      {history[0] ? `${history[0].predictedPercent}%` : '—'}
                    </div>
                  </div>
                </div>

                {history[0] && (
                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
                    <div className="text-xs font-mono text-blue-800">
                      Latest Milestone · {history[0].stepName}
                    </div>
                    <div className="text-sm font-medium text-slate-900 tabular-nums">
                      {history[0].previousTotal}/{history[0].previousMax} →{' '}
                      {history[0].predictedTotal}/{history[0].predictedMax} projected marks
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('predictor')}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4" />
                  Launch Mark Predictor
                </button>
                <button
                  type="button"
                  onClick={onDownloadExcel}
                  className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Download My Excel Sheet (.xlsx)
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Interactive Journey Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('predictor')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">01. Input</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800">
            Subject or Whole Marks
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            Enter previous exam scores subject-by-subject or as a single combined total.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('predictor')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">02. Forecast</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800">
            Score Prediction &amp; Plan
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            See your projected board score, safe-to-optimistic range, and priority study blueprint.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('climb')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">03. Interactive Lab</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800">
            What-If Boost &amp; Quiz
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            Test mark improvements, unlock college cutoffs, and take a 3-question boost quiz.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('coach')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">04. Mentorship</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800 inline-flex items-center gap-1.5">
            Vetri Buddy Chatbot
            <BookOpen className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            Chat anytime with your study mentor for timetables, topic clarity, and exam tips.
          </p>
        </button>
      </section>
    </div>
  );
};
