import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getAvatarById } from '../data/avatars';
import { getStepIndexForPercent, STREAM_PRESETS, VICTORY_STEPS } from '../data/streams';
import {
  AvatarId,
  EntryMode,
  PredictionReport,
  SavedMarkRecord,
  StreamId,
  StudentProfile,
  SubjectMark,
} from '../types';
import { HitsCourseRecommender } from './HitsCourseRecommender';
import { VictoryStaircaseSvg } from './VictoryStaircaseSvg';
import {
  apiUrl,
  isStaticPagesWithoutBackend,
  LIVE_AI_APP_URL,
  readApiResponse,
} from '../utils/apiResponse';
import { localBuildAndSavePrediction } from '../utils/localExcelStore';

interface ScorePredictorStudioProps {
  student: StudentProfile | null;
  avatarId: AvatarId;
  token: string | null;
  stream: StreamId;
  onStreamChange: (stream: StreamId) => void;
  entryMode: EntryMode;
  onEntryModeChange: (mode: EntryMode) => void;
  subjects: SubjectMark[];
  onSubjectsChange: (subjects: SubjectMark[]) => void;
  wholeObtained: number;
  wholeMax: number;
  onWholeChange: (obtained: number, max: number) => void;
  prediction: PredictionReport | null;
  onPredictionCreated: (report: PredictionReport, localHistory?: SavedMarkRecord[]) => void;
  history: SavedMarkRecord[];
  onDownloadExcel: () => void;
  onPromptLogin: () => void;
  onGoToClimbLab: () => void;
  selectedCourseId?: string | null;
  onSelectCourse?: (courseId: string, courseTitle: string) => void;
  onAskBuddy?: (question: string) => void;
}

export const ScorePredictorStudio: React.FC<ScorePredictorStudioProps> = ({
  student,
  avatarId,
  token,
  stream,
  onStreamChange,
  entryMode,
  onEntryModeChange,
  subjects,
  onSubjectsChange,
  wholeObtained,
  wholeMax,
  onWholeChange,
  prediction,
  onPredictionCreated,
  history,
  onDownloadExcel,
  onPromptLogin,
  onGoToClimbLab,
  selectedCourseId,
  onSelectCourse,
  onAskBuddy,
}) => {
  const [studyHoursBoost, setStudyHoursBoost] = useState<number>(1.5);
  const [practiceFrequency, setPracticeFrequency] = useState<'biweekly' | 'weekly' | 'daily'>(
    'weekly'
  );
  const [newSubjectName, setNewSubjectName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPredictionPopup, setShowPredictionPopup] = useState(false);
  const [latestPredictionReport, setLatestPredictionReport] = useState<PredictionReport | null>(null);

  const avatar = getAvatarById(avatarId);

  const livePreview = useMemo(() => {
    const practiceMultiplier =
      practiceFrequency === 'daily' ? 1.35 : practiceFrequency === 'weekly' ? 1.1 : 0.9;

    if (entryMode === 'subject') {
      const prevTotal = subjects.reduce((sum, s) => sum + s.obtained, 0);
      const prevMax = subjects.reduce((sum, s) => sum + s.max, 0) || 100;
      const subjProjected = subjects.map((sub) => {
        const headroom = Math.max(0, sub.max - sub.obtained);
        const lift = Math.min(
          headroom,
          Math.round(headroom * (0.14 + studyHoursBoost * 0.045) * practiceMultiplier)
        );
        const predicted = Math.min(sub.max, sub.obtained + lift);
        return {
          name: sub.name,
          previous: sub.obtained,
          max: sub.max,
          predicted,
          gain: predicted - sub.obtained,
        };
      });
      const predTotal = subjProjected.reduce((sum, s) => sum + s.predicted, 0);
      const prevPct = (prevTotal / prevMax) * 100;
      const predPct = (predTotal / prevMax) * 100;
      return {
        prevTotal,
        prevMax,
        prevPct,
        predTotal,
        predPct,
        safeTotal: Math.round(prevTotal + (predTotal - prevTotal) * 0.55),
        optimisticTotal: Math.min(
          prevMax,
          Math.round(predTotal + (prevMax - predTotal) * 0.25)
        ),
        subjProjected,
      };
    } else {
      const safeMax = Math.max(1, wholeMax);
      const safeObtained = Math.min(safeMax, Math.max(0, wholeObtained));
      const headroom = safeMax - safeObtained;
      const lift = Math.min(
        headroom,
        Math.round(headroom * (0.14 + studyHoursBoost * 0.045) * practiceMultiplier)
      );
      const predTotal = Math.min(safeMax, safeObtained + lift);
      const prevPct = (safeObtained / safeMax) * 100;
      const predPct = (predTotal / safeMax) * 100;
      return {
        prevTotal: safeObtained,
        prevMax: safeMax,
        prevPct,
        predTotal,
        predPct,
        safeTotal: Math.round(safeObtained + (predTotal - safeObtained) * 0.55),
        optimisticTotal: Math.min(
          safeMax,
          Math.round(predTotal + (safeMax - predTotal) * 0.25)
        ),
        subjProjected: [
          {
            name: 'Overall Exam Aggregate',
            previous: safeObtained,
            max: safeMax,
            predicted: predTotal,
            gain: predTotal - safeObtained,
          },
        ],
      };
    }
  }, [entryMode, subjects, wholeObtained, wholeMax, studyHoursBoost, practiceFrequency]);

  const handleSubjectMarkChange = (id: string, val: number) => {
    onSubjectsChange(
      subjects.map((sub) => {
        if (sub.id !== id) return sub;
        const clamped = Math.max(0, Math.min(sub.max, Math.round(val) || 0));
        return { ...sub, obtained: clamped };
      })
    );
  };

  const applyInteractivePreset = (targetPercent: number) => {
    if (entryMode === 'subject') {
      onSubjectsChange(
        subjects.map((sub, idx) => {
          const variance = ((idx % 3) - 1) * 4;
          const next = Math.max(
            20,
            Math.min(sub.max, Math.round((sub.max * targetPercent) / 100 + variance))
          );
          return { ...sub, obtained: next };
        })
      );
    } else {
      onWholeChange(Math.round((wholeMax * targetPercent) / 100), wholeMax);
    }
  };

  const handleAddSubject = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed || subjects.length >= 10) return;
    onSubjectsChange([
      ...subjects,
      {
        id: `custom-${Date.now()}`,
        name: trimmed,
        obtained: 75,
        max: 100,
      },
    ]);
    setNewSubjectName('');
  };

  const handleRemoveSubject = (id: string) => {
    if (subjects.length <= 1) return;
    onSubjectsChange(subjects.filter((s) => s.id !== id));
  };

  const handleResetPreset = () => {
    const preset = STREAM_PRESETS[stream];
    onSubjectsChange(preset.subjects.map((s) => ({ ...s })));
    onWholeChange(
      preset.subjects.reduce((a, b) => a + b.obtained, 0),
      preset.totalMax
    );
  };

  const handleRunPrediction = async () => {
    setErrorMsg(null);

    if (isStaticPagesWithoutBackend()) {
      const { report, history: updatedHistory } = localBuildAndSavePrediction({
        student,
        entryMode,
        stream,
        subjects,
        wholeObtained,
        wholeMax,
        studyHoursBoost,
        practiceFrequency,
      });
      onPredictionCreated(report, student ? updatedHistory : undefined);
      setLatestPredictionReport(report);
      setShowPredictionPopup(true);
      return;
    }

    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const body =
        entryMode === 'subject'
          ? {
              entryMode,
              stream,
              subjects: subjects.map((s) => ({
                name: s.name,
                obtained: s.obtained,
                max: s.max,
              })),
              studyHoursBoost,
              practiceFrequency,
            }
          : {
              entryMode,
              stream,
              wholeObtained,
              wholeMax,
              studyHoursBoost,
              practiceFrequency,
            };

      const res = await fetch(apiUrl('/api/predict'), {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const parsed = await readApiResponse<PredictionReport>(res);
      if (!parsed.ok || !parsed.data) {
        setErrorMsg(parsed.errorMessage || 'Could not generate prediction.');
        return;
      }
      const data = parsed.data;

      const presetPathways = STREAM_PRESETS[stream].pathways.map((p) => {
        const diff = p.cutoffPercent - data.predictedPercent;
        const status: 'Unlocked' | 'Within Reach' | 'Stretch Goal' =
          diff <= 0 ? 'Unlocked' : diff <= 8 ? 'Within Reach' : 'Stretch Goal';
        return {
          ...p,
          status,
        };
      });

      const finalReport = {
        ...data,
        unlockedPathways: presetPathways,
      };

      onPredictionCreated(finalReport);
      setLatestPredictionReport(finalReport);
      setShowPredictionPopup(true);
    } catch {
      setErrorMsg('Connection error while generating AI prediction.');
    } finally {
      setLoading(false);
    }
  };

  const activeCurrentPct = livePreview.prevPct;
  const activePredictedPct = livePreview.predPct;
  const activeCurrentStep = getStepIndexForPercent(activeCurrentPct);
  const activePredictedStep = getStepIndexForPercent(activePredictedPct);

  return (
    <div className="space-y-8">
      {/* Interactive Mission Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <img
            src={avatar.imagePath}
            alt={avatar.role}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-700 shrink-0"
          />
          <div>
            <div className="text-xs font-mono text-blue-700 font-medium">
              Interactive Score Mode · {avatar.name} ({avatar.role})
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
              Adjust Marks Live &amp; Watch {avatar.name} Climb
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {student ? (
            <button
              type="button"
              onClick={onDownloadExcel}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel History
            </button>
          ) : (
            <button
              type="button"
              onClick={onPromptLogin}
              className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Sign In to Save in Excel
            </button>
          )}
        </div>
      </div>

      {/* Two-Zone Educational Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Control Deck (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          {/* Quick Interactive Scenario Tryouts */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Quick Interactive Scenarios
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => applyInteractivePreset(64)}
                className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap truncate"
              >
                Comeback (64%)
              </button>
              <button
                type="button"
                onClick={() => applyInteractivePreset(80)}
                className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap truncate"
              >
                Distinction (80%)
              </button>
              <button
                type="button"
                onClick={() => applyInteractivePreset(92)}
                className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap truncate"
              >
                Centum Push (92%)
              </button>
            </div>
          </div>

          {/* Stream Selector */}
          <div>
            <label
              htmlFor="predictor-stream"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Class &amp; Stream Preset
            </label>
            <select
              id="predictor-stream"
              value={stream}
              onChange={(e) => onStreamChange(e.target.value as StreamId)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {Object.values(STREAM_PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          {/* Entry Mode Toggle: Subject-Wise vs Whole */}
          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Mark Entry Mode
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onEntryModeChange('subject')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  entryMode === 'subject'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Subject-Wise Marks
              </button>
              <button
                type="button"
                onClick={() => onEntryModeChange('whole')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  entryMode === 'whole'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Whole Exam Total
              </button>
            </div>
          </div>

          {/* Mark Inputs */}
          {entryMode === 'subject' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Interactive Subject Dials
                </span>
                <button
                  type="button"
                  onClick={handleResetPreset}
                  className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>

              <div className="space-y-3">
                {subjects.map((sub) => {
                  const pct = Math.round((sub.obtained / sub.max) * 100);
                  const statusText =
                    pct < 70 ? 'Focus Area' : pct < 88 ? 'Steady' : 'Strong';
                  const statusColor =
                    pct < 70
                      ? 'text-amber-700'
                      : pct < 88
                      ? 'text-blue-700'
                      : 'text-emerald-700';

                  return (
                    <div
                      key={sub.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {sub.name}
                          </div>
                          <div className={`text-[11px] font-medium ${statusColor}`}>
                            {statusText} · {pct}%
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease ${sub.name} by 5`}
                            onClick={() =>
                              handleSubjectMarkChange(sub.id, sub.obtained - 5)
                            }
                            className="w-7 h-7 rounded-md bg-white border border-slate-200 hover:border-slate-400 flex items-center justify-center text-slate-700 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={sub.max}
                            aria-label={`${sub.name} marks`}
                            value={sub.obtained}
                            onChange={(e) =>
                              handleSubjectMarkChange(sub.id, Number(e.target.value))
                            }
                            className="w-14 px-1.5 py-1 text-center text-sm font-mono font-bold bg-white border border-slate-300 rounded-md tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${sub.name} by 5`}
                            onClick={() =>
                              handleSubjectMarkChange(sub.id, sub.obtained + 5)
                            }
                            className="w-7 h-7 rounded-md bg-white border border-slate-200 hover:border-slate-400 flex items-center justify-center text-slate-700 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          {subjects.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSubject(sub.id)}
                              aria-label={`Remove ${sub.name}`}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={sub.max}
                        value={sub.obtained}
                        aria-label={`${sub.name} slider`}
                        onChange={(e) =>
                          handleSubjectMarkChange(sub.id, Number(e.target.value))
                        }
                        className="w-full accent-blue-700 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {subjects.length < 10 && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Add another subject..."
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="whole-obtained"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Total Marks Scored
                  </label>
                  <input
                    id="whole-obtained"
                    type="number"
                    min={0}
                    max={wholeMax}
                    value={wholeObtained}
                    onChange={(e) =>
                      onWholeChange(
                        Math.min(wholeMax, Math.max(0, Number(e.target.value) || 0)),
                        wholeMax
                      )
                    }
                    className="w-full px-3 py-2.5 text-lg font-mono font-bold bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="whole-max"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Maximum Possible Marks
                  </label>
                  <input
                    id="whole-max"
                    type="number"
                    min={100}
                    max={1200}
                    value={wholeMax}
                    onChange={(e) => {
                      const newMax = Math.max(10, Number(e.target.value) || 500);
                      onWholeChange(Math.min(wholeObtained, newMax), newMax);
                    }}
                    className="w-full px-3 py-2.5 text-lg font-mono font-bold bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1 tabular-nums">
                  <span>Slide to Test Total Score</span>
                  <span>
                    {wholeObtained} / {wholeMax} (
                    {((wholeObtained / Math.max(1, wholeMax)) * 100).toFixed(1)}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={wholeMax}
                  value={wholeObtained}
                  onChange={(e) => onWholeChange(Number(e.target.value), wholeMax)}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Effort Boosters */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">
                  Daily Extra Study Commitment
                </span>
                <span className="font-mono font-semibold text-blue-800 tabular-nums">
                  +{studyHoursBoost.toFixed(1)} hrs / day
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={studyHoursBoost}
                onChange={(e) => setStudyHoursBoost(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                <span>0h</span>
                <span>1h</span>
                <span>2h</span>
                <span>3h</span>
                <span>4h</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Mock Test Practice Rhythm
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['biweekly', 'weekly', 'daily'] as const).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setPracticeFrequency(freq)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      practiceFrequency === freq
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleRunPrediction}
            className="w-full py-3 px-4 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {loading
              ? 'Generating AI Prediction & Blueprint...'
              : isStaticPagesWithoutBackend()
              ? 'Calculate Prediction & Save to Excel'
              : 'Generate Official AI Prediction & Save'}
          </button>

          {isStaticPagesWithoutBackend() && (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
              Running in GitHub Pages quantitative mode (saves to your browser &amp;{' '}
              <code>.xlsx</code> export). For Gemini AI personalized tips,{' '}
              <a
                href={LIVE_AI_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 font-semibold underline hover:text-blue-900"
              >
                open the Live AI Studio App
              </a>
              .
            </div>
          )}
        </div>

        {/* Right Interactive Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Score KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Previous Exam</div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {livePreview.prevTotal}
                <span className="text-sm font-normal text-slate-500">
                  {' '}
                  / {livePreview.prevMax}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                {livePreview.prevPct.toFixed(1)}% · {VICTORY_STEPS[activeCurrentStep].name}
              </div>
            </div>

            <div className="bg-white border border-blue-300 rounded-xl p-5">
              <div className="text-xs font-semibold text-blue-800">Live Predicted Score</div>
              <div className="text-2xl font-bold font-mono text-blue-900 tabular-nums mt-1">
                {livePreview.predTotal}
                <span className="text-sm font-normal text-slate-500">
                  {' '}
                  / {livePreview.prevMax}
                </span>
              </div>
              <div className="text-xs font-mono text-emerald-700 font-semibold mt-1 tabular-nums">
                ▲ +{livePreview.predTotal - livePreview.prevTotal} marks (
                {activePredictedPct.toFixed(1)}%)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Projected Range</div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {livePreview.safeTotal} – {livePreview.optimisticTotal}
              </div>
              <div className="text-xs text-amber-700 font-medium mt-1">
                Goal: {VICTORY_STEPS[activePredictedStep].name}
              </div>
            </div>
          </div>

          {/* Interactive Ascending Staircase with Character Climber */}
          <VictoryStaircaseSvg
            currentPercent={activeCurrentPct}
            predictedPercent={activePredictedPct}
            currentStepIndex={activeCurrentStep}
            predictedStepIndex={activePredictedStep}
            studentName={student?.studentName || 'Student'}
            avatarId={avatarId}
            totalMax={livePreview.prevMax}
          />

          {/* AI Coaching Blueprint */}
          {prediction ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-mono text-emerald-700 font-medium">
                    {prediction.recordId
                      ? `Saved to Excel Ledger · ${prediction.recordId}`
                      : 'AI Prediction Ready'}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    Your Personalized Vetri Padigal Blueprint
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onGoToClimbLab}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Open What-If &amp; Quiz Lab
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{prediction.coachSummary}</p>

              {/* Subject-by-Subject Predicted Growth */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Subject-Wise Forecast &amp; Focus Strategy
                </div>
                <div className="space-y-3">
                  {prediction.subjectPredictions.map((sub) => {
                    const prevW = Math.round((sub.previous / sub.max) * 100);
                    const predW = Math.round((sub.predicted / sub.max) * 100);
                    const priorityLabel =
                      sub.priority === 'focus'
                        ? 'Priority Boost'
                        : sub.priority === 'steady'
                        ? 'Steady Climb'
                        : 'High Strength';
                    const priorityColor =
                      sub.priority === 'focus'
                        ? 'text-amber-700'
                        : sub.priority === 'steady'
                        ? 'text-blue-700'
                        : 'text-emerald-700';

                    return (
                      <div
                        key={sub.name}
                        className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 text-sm">
                            <span className="font-semibold text-slate-900">{sub.name}</span>
                            <span className={`text-xs font-medium ${priorityColor}`}>
                              {priorityLabel}
                            </span>
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-700">
                            {sub.previous} →{' '}
                            <strong className="text-blue-800">{sub.predicted}</strong> / {sub.max}{' '}
                            <span className="text-emerald-700 font-semibold">(+{sub.gain})</span>
                          </div>
                        </div>
                        <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden relative">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all"
                            style={{ width: `${predW}%` }}
                          />
                          <div
                            className="h-full bg-blue-800 rounded-full absolute inset-y-0 left-0 transition-all"
                            style={{ width: `${prevW}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-600">{sub.tip}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3-Step Action Plan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {prediction.actionPlan.map((step, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="text-xs font-mono text-blue-700">Step 0{i + 1}</div>
                    <div className="text-sm font-semibold text-slate-900">{step.title}</div>
                    <div className="text-xs text-slate-600">{step.target}</div>
                    <div className="text-xs font-semibold text-emerald-700 pt-1">
                      Impact: {step.impact}
                    </div>
                  </div>
                ))}
              </div>

              {/* Vetri Mantra */}
              <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-amber-300">Vetri Mantra</div>
                  <div className="text-sm font-medium mt-0.5">{prediction.vetriMantra}</div>
                </div>
                <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900">
                  Live Interactive Climb Active
                </div>
                <p className="text-xs text-slate-600 max-w-xl">
                  Tap <strong>- / +</strong> or drag any mark slider on the left to watch{' '}
                  {avatar.name} climb in real time. Click{' '}
                  <strong>Generate Official AI Prediction &amp; Save</strong> for your tailored
                  subject action plan.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToClimbLab}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open What-If &amp; Quiz Lab
              </button>
            </div>
          )}

          {/* Eligible Courses at Hindustan Institute of Technology and Science (HITS) */}
          <HitsCourseRecommender
            stream={stream}
            predictedPercent={prediction ? prediction.predictedPercent : activePredictedPct}
            subjects={subjects}
            selectedCourseId={selectedCourseId}
            onSelectCourse={onSelectCourse}
            onAskBuddy={onAskBuddy}
          />

          {/* Excel Saved History Table */}
          {student && history.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Saved Excel Prediction History ({student.studentName})
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {history.length} records
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Mode</th>
                      <th className="py-2 pr-3 font-medium">Previous</th>
                      <th className="py-2 pr-3 font-medium">Predicted</th>
                      <th className="py-2 pr-3 font-medium">Victory Step</th>
                      <th className="py-2 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {history.slice(0, 6).map((row) => (
                      <tr key={row.recordId} className="text-slate-700">
                        <td className="py-2.5 pr-3 capitalize">{row.entryMode}</td>
                        <td className="py-2.5 pr-3 font-mono">
                          {row.previousTotal}/{row.previousMax}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-blue-800">
                          {row.predictedTotal}/{row.predictedMax} ({row.predictedPercent}%)
                        </td>
                        <td className="py-2.5 pr-3">{row.stepName}</td>
                        <td className="py-2.5 text-right text-slate-500">
                          {new Date(row.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
