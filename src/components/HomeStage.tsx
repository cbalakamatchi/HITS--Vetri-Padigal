import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  FileSpreadsheet,
  GraduationCap,
  ImagePlus,
  Lock,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { CHARACTER_AVATARS, getAvatarById } from '../data/avatars';
import { STREAM_PRESETS } from '../data/streams';
import { AvatarId, SavedMarkRecord, StreamId, StudentProfile } from '../types';
import { CollegeCrestLogo } from './CollegeCrestLogo';
import {
  apiUrl,
  isStaticPagesWithoutBackend,
  LIVE_AI_APP_URL,
  readApiResponse,
} from '../utils/apiResponse';
import { localLoginStudent, localRegisterStudent } from '../utils/localExcelStore';

interface HomeStageProps {
  student: StudentProfile | null;
  collegeLogoUrl: string | null;
  onUploadCollegeLogo: (dataUrl: string) => Promise<string | null>;
  onResetCollegeLogo: () => Promise<void>;
  selectedGuestAvatar: AvatarId;
  onSelectGuestAvatar: (avatarId: AvatarId) => void;
  onUpdateAvatar: (avatarId: AvatarId) => Promise<void>;
  history: SavedMarkRecord[];
  onAuthSuccess: (token: string, student: StudentProfile, history: SavedMarkRecord[]) => void;
  onNavigate: (tab: 'home' | 'predictor' | 'climb' | 'coach') => void;
  onDownloadExcel: () => void;
  authSectionRef?: React.RefObject<HTMLDivElement | null>;
}

export const HomeStage: React.FC<HomeStageProps> = ({
  student,
  collegeLogoUrl,
  onUploadCollegeLogo,
  onResetCollegeLogo,
  selectedGuestAvatar,
  onSelectGuestAvatar,
  onUpdateAvatar,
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
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const activeAvatar = getAvatarById(student ? student.avatarId : selectedGuestAvatar);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);

    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setLogoError('Please choose a PNG, JPG, or WebP logo file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo image must be under 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setLogoUploading(true);
      const err = await onUploadCollegeLogo(result);
      setLogoUploading(false);
      if (err) setLogoError(err);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    if (isStaticPagesWithoutBackend()) {
      try {
        const localResult =
          authTab === 'register'
            ? await localRegisterStudent({
                studentName: studentName.trim(),
                password,
                stream,
                avatarId: selectedGuestAvatar,
              })
            : await localLoginStudent({
                studentName: studentName.trim(),
                password,
                avatarId: selectedGuestAvatar,
              });

        if (!localResult.ok || !localResult.token || !localResult.student) {
          setErrorMsg(localResult.error || 'Authentication failed. Please check your details.');
          return;
        }

        onAuthSuccess(localResult.token, localResult.student, localResult.history || []);
        setPassword('');
        onNavigate('predictor');
      } catch {
        setErrorMsg('Unable to save student login locally in this browser.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const endpoint = authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authTab === 'register'
          ? {
              studentName: studentName.trim(),
              password,
              stream,
              avatarId: selectedGuestAvatar,
            }
          : {
              studentName: studentName.trim(),
              password,
              avatarId: selectedGuestAvatar,
            };

      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const parsed = await readApiResponse<{
        token: string;
        student: StudentProfile;
        history?: SavedMarkRecord[];
      }>(res);

      if (!parsed.ok || !parsed.data) {
        setErrorMsg(parsed.errorMessage || 'Authentication failed. Please check your details.');
        return;
      }
      const data = parsed.data;

      onAuthSuccess(data.token, data.student, data.history || []);
      setPassword('');
      // Immediately enter interactive mode studio upon login/registration
      onNavigate('predictor');
    } catch {
      setErrorMsg('Network error connecting to the student Excel server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickAvatar = async (id: AvatarId) => {
    if (student) {
      setSavingAvatar(true);
      await onUpdateAvatar(id);
      setSavingAvatar(false);
    } else {
      onSelectGuestAvatar(id);
    }
  };

  return (
    <div className="space-y-12">
      {/* Asymmetric Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: College Logo, Program Story & Sunlit Steps Artwork */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div>
            {/* Institutional Crest + Uploadable College Logo + Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className="w-24 h-24 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 overflow-hidden">
                  {collegeLogoUrl ? (
                    <img
                      src={collegeLogoUrl}
                      alt="College Logo"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <CollegeCrestLogo size={78} />
                  )}
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={logoUploading}
                    onClick={() => logoInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="w-3 h-3" />
                    {logoUploading
                      ? 'Saving...'
                      : collegeLogoUrl
                      ? 'Change Logo'
                      : 'Insert College Logo'}
                  </button>
                  {collegeLogoUrl && (
                    <button
                      type="button"
                      onClick={onResetCollegeLogo}
                      aria-label="Reset default crest"
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {logoError && (
                  <div className="text-[11px] text-red-600 text-center max-w-[140px]">
                    {logoError}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-700 font-medium">
                  Hindustan Institute of Technology and Science (HITS) · 2026
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                  Vetri Padigal ’26
                </h1>
                <p className="text-sm text-slate-600">
                  Steps to Victory — School Mark Predictor &amp; HITS Programme Guide
                </p>
              </div>
            </div>

            {/* Program Description */}
            <div className="py-6 space-y-4">
              <p className="text-base text-slate-700 leading-relaxed max-w-[68ch]">
                <strong>Vetri Padigal ’26</strong> guides school students from their current exam
                scores toward eligible degree programmes at{' '}
                <strong>Hindustan Institute of Technology and Science (HITS)</strong>. Choose your
                character, enter subject-wise or total marks, discover matching B.Tech, B.Sc.,
                BCA, B.Com, BBA, and B.Arch courses, and practice Class 12 CBSE &amp; State Board
                subjects.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>Choose Your Character</span>
                <span aria-hidden="true">·</span>
                <span>Live Interactive Score Climb</span>
                <span aria-hidden="true">·</span>
                <span>Excel Student Ledger Sync</span>
              </div>
            </div>
          </div>

          {/* Campus Illustration Frame */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/9]">
            {!heroImgFailed ? (
              <img
                src="./src/assets/images/vetri_hero_aspiration_1796129803463.jpg"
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
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-4 sm:p-5 flex items-end justify-between gap-4">
              <div className="text-white">
                <div className="text-xs font-mono text-amber-300">Interactive Mission Mode</div>
                <div className="text-sm sm:text-base font-semibold">
                  Pick your character and start climbing the Victory Steps live.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('predictor')}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                Enter Interactive Mode
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Student Login / Character Picker / Active Passport */}
        <div
          ref={authSectionRef}
          className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
        >
          {!student ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono text-blue-700 font-medium">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Excel Student Portal</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Choose Character &amp; Sign In
                </h2>
                <p className="text-xs text-slate-600">
                  Pick your profile character and enter your name &amp; password to save your
                  journey in the Vetri Padigal ’26 Excel workbook.
                </p>
              </div>

              {/* Character Selector Grid */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Step 1 · Select Your Profile Character
                  </span>
                  <span className="font-mono text-blue-800 font-semibold">
                    {activeAvatar.name} · {activeAvatar.role}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {CHARACTER_AVATARS.map((char) => {
                    const isSelected = char.id === activeAvatar.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => handlePickAvatar(char.id)}
                        title={`${char.name} — ${char.role}`}
                        className={`relative rounded-xl overflow-hidden border-2 transition-transform cursor-pointer aspect-square focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isSelected
                            ? 'border-blue-700 scale-[1.03] shadow-sm'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={char.imagePath}
                          alt={`${char.name} — ${char.role}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-blue-700 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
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

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="vp-student-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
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
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vp-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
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
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {authTab === 'register' && (
                  <div>
                    <label
                      htmlFor="vp-stream"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Class &amp; Academic Stream
                    </label>
                    <select
                      id="vp-stream"
                      value={stream}
                      onChange={(e) => setStream(e.target.value as StreamId)}
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                    ? 'Saving Profile to Excel...'
                    : authTab === 'register'
                    ? `Join as ${activeAvatar.name} & Launch Studio`
                    : 'Sign In & Launch Studio'}
                </button>

                {isStaticPagesWithoutBackend() && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                    GitHub Pages saves your login date &amp; downloadable <code>.xlsx</code> sheet
                    in this browser.{' '}
                    <a
                      href={LIVE_AI_APP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 font-semibold underline hover:text-blue-900"
                    >
                      Open Live AI Studio App
                    </a>{' '}
                    for Gemini AI coaching &amp; shared server Excel.
                  </div>
                )}
              </form>
            </div>
          ) : (
            <div className="space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-5">
                {/* Active Student Character Header */}
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                  <img
                    src={activeAvatar.imagePath}
                    alt={activeAvatar.role}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-700 shrink-0"
                  />
                  <div>
                    <div className="text-xs font-mono text-emerald-700 font-medium">
                      Active Excel Pass · {student.studentId}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                      {student.studentName}
                    </h2>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {activeAvatar.name} ({activeAvatar.role}) ·{' '}
                      {STREAM_PRESETS[student.stream]?.shortLabel}
                    </div>
                  </div>
                </div>

                {/* Quick Switch Character anytime */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Switch Your Profile Character
                    </span>
                    {savingAvatar && (
                      <span className="font-mono text-blue-700">Saving to Excel...</span>
                    )}
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {CHARACTER_AVATARS.map((char) => {
                      const isSelected = char.id === student.avatarId;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => handlePickAvatar(char.id)}
                          title={`${char.name} — ${char.role}`}
                          className={`relative rounded-xl overflow-hidden border-2 transition-transform cursor-pointer aspect-square ${
                            isSelected
                              ? 'border-blue-700 scale-[1.03]'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <img
                            src={char.imagePath}
                            alt={char.role}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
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

                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    <strong className="text-slate-800">Last Login:</strong>{' '}
                    {student.lastLoginAt
                      ? new Date(student.lastLoginAt).toLocaleString()
                      : 'Just now'}
                  </span>
                  {student.createdAt && (
                    <span>
                      <strong className="text-slate-800">Joined:</strong>{' '}
                      {new Date(student.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('predictor')}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Enter Interactive Score Studio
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
            Tap +/- dials or drag live sliders to enter subject-wise or total marks.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('predictor')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">02. Live Climb</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800">
            Watch Your Character Climb
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            See your chosen profile character step up the Victory Staircase in real time.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('climb')}
          className="text-left p-5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl transition-colors cursor-pointer group"
        >
          <div className="text-xs font-mono text-slate-500">03. Syllabus Arena</div>
          <div className="text-base font-semibold text-slate-900 mt-1 group-hover:text-blue-800">
            Flashcards, Matching &amp; Quiz
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            Master CBSE &amp; State Board 12th Physics, Chemistry, Maths, Biology, and CS.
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
            Chat anytime with your study mentor for timetables, topic clarity, and tips.
          </p>
        </button>
      </section>
    </div>
  );
};
