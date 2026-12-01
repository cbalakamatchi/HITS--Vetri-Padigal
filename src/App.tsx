import React, { useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { HomeStage } from './components/HomeStage';
import { ScorePredictorStudio } from './components/ScorePredictorStudio';
import { VetriBuddyChat } from './components/VetriBuddyChat';
import { VetriClimbLab } from './components/VetriClimbLab';
import { STREAM_PRESETS } from './data/streams';
import {
  ChatMessage,
  EntryMode,
  PredictionReport,
  SavedMarkRecord,
  StreamId,
  StudentProfile,
  SubjectMark,
} from './types';

type ActiveTab = 'home' | 'predictor' | 'climb' | 'coach';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [token, setToken] = useState<string | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [history, setHistory] = useState<SavedMarkRecord[]>([]);

  // Shared marks & prediction state across Predictor, Climb Lab, and Chatbot
  const [stream, setStream] = useState<StreamId>('class12_cs');
  const [entryMode, setEntryMode] = useState<EntryMode>('subject');
  const [subjects, setSubjects] = useState<SubjectMark[]>(
    STREAM_PRESETS.class12_cs.subjects.map((s) => ({ ...s }))
  );
  const [wholeObtained, setWholeObtained] = useState<number>(481);
  const [wholeMax, setWholeMax] = useState<number>(600);
  const [prediction, setPrediction] = useState<PredictionReport | null>(null);

  // Chatbot state + quick drawer
  const [chatOpen, setChatOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Vanakkam & welcome to Vetri Padigal ’26! I am Vetri Buddy, your study mentor. Enter your previous marks in the Predictor or ask me anything about boosting your score and choosing your college stream.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const authSectionRef = useRef<HTMLDivElement | null>(null);

  const handleStreamChange = (newStream: StreamId) => {
    setStream(newStream);
    const preset = STREAM_PRESETS[newStream];
    setSubjects(preset.subjects.map((s) => ({ ...s })));
    const presetTotal = preset.subjects.reduce((acc, s) => acc + s.obtained, 0);
    setWholeObtained(presetTotal);
    setWholeMax(preset.totalMax);
    setPrediction(null);
  };

  const handleAuthSuccess = (
    newToken: string,
    profile: StudentProfile,
    savedHistory: SavedMarkRecord[]
  ) => {
    setToken(newToken);
    setStudent(profile);
    setHistory(savedHistory);
    handleStreamChange(profile.stream);
    setMessages((prev) => [
      ...prev,
      {
        id: `greet-${Date.now()}`,
        role: 'assistant',
        text: `Welcome aboard, ${profile.studentName}! Your Excel pass is active (${savedHistory.length} saved runs). Head to the Predictor whenever you are ready to forecast your final marks.`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleSignOut = () => {
    setToken(null);
    setStudent(null);
    setHistory([]);
    setActiveTab('home');
  };

  const handlePredictionCreated = async (report: PredictionReport) => {
    setPrediction(report);
    if (token) {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setHistory(data.history || []);
        }
      } catch {
        // Ignore transient refresh failure; report is already rendered
      }
    }
  };

  const handleDownloadExcel = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/export-excel', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vetri_padigal_26_${(student?.studentName || 'student')
        .replace(/[^a-z0-9_-]/gi, '_')
        .toLowerCase()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore network cancellation
    }
  };

  const handlePromptLogin = () => {
    setActiveTab('home');
    setTimeout(() => {
      authSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleAskBuddy = (question: string) => {
    setQueuedPrompt(question);
    if (activeTab !== 'coach') {
      setChatOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vetri Padigal ’26
          </button>

          {/* Zone 2: 4 single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto text-sm font-medium"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'predictor', label: 'Predictor' },
                { id: 'climb', label: 'Vetri Climb' },
                { id: 'coach', label: 'Study Coach' },
              ] as const
            ).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-blue-800 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {student ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePromptLogin}
                className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Student Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'home' && (
          <HomeStage
            student={student}
            history={history}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={(tab) => setActiveTab(tab)}
            onDownloadExcel={handleDownloadExcel}
            authSectionRef={authSectionRef}
          />
        )}

        {activeTab === 'predictor' && (
          <ScorePredictorStudio
            student={student}
            token={token}
            stream={stream}
            onStreamChange={handleStreamChange}
            entryMode={entryMode}
            onEntryModeChange={setEntryMode}
            subjects={subjects}
            onSubjectsChange={setSubjects}
            wholeObtained={wholeObtained}
            wholeMax={wholeMax}
            onWholeChange={(obtained, max) => {
              setWholeObtained(obtained);
              setWholeMax(max);
            }}
            prediction={prediction}
            onPredictionCreated={handlePredictionCreated}
            history={history}
            onDownloadExcel={handleDownloadExcel}
            onPromptLogin={handlePromptLogin}
            onGoToClimbLab={() => setActiveTab('climb')}
          />
        )}

        {activeTab === 'climb' && (
          <VetriClimbLab
            studentName={student?.studentName || 'Student'}
            stream={stream}
            entryMode={entryMode}
            subjects={subjects}
            wholeObtained={wholeObtained}
            wholeMax={wholeMax}
            prediction={prediction}
            onAskBuddy={handleAskBuddy}
          />
        )}

        {activeTab === 'coach' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="pb-2 border-b border-slate-200">
              <div className="text-xs font-mono text-blue-700 font-medium">
                Personal Academic Mentor
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Chat with Vetri Buddy
              </h2>
            </div>
            <VetriBuddyChat
              studentName={student?.studentName || 'Student'}
              stream={stream}
              entryMode={entryMode}
              subjects={subjects}
              wholeObtained={wholeObtained}
              wholeMax={wholeMax}
              prediction={prediction}
              messages={messages}
              onMessagesChange={setMessages}
              queuedPrompt={queuedPrompt}
              onClearQueuedPrompt={() => setQueuedPrompt(null)}
            />
          </div>
        )}
      </main>

      {/* Dockable Quick-Ask Chatbot Drawer (when not on full Study Coach tab) */}
      {activeTab !== 'coach' && (
        <div className="fixed bottom-5 right-5 z-40">
          {!chatOpen ? (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 text-amber-400" />
              Ask Vetri Buddy
            </button>
          ) : (
            <div className="w-[360px] sm:w-[400px] max-w-[calc(100vw-2rem)] shadow-2xl rounded-2xl relative">
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close Vetri Buddy chat"
                className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <VetriBuddyChat
                studentName={student?.studentName || 'Student'}
                stream={stream}
                entryMode={entryMode}
                subjects={subjects}
                wholeObtained={wholeObtained}
                wholeMax={wholeMax}
                prediction={prediction}
                messages={messages}
                onMessagesChange={setMessages}
                queuedPrompt={queuedPrompt}
                onClearQueuedPrompt={() => setQueuedPrompt(null)}
                compact
              />
            </div>
          )}
        </div>
      )}

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>Vetri Padigal ’26 · School Student Academic Forecasting Program</div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('predictor')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Predictor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('climb')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Vetri Climb
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coach')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Study Coach
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
