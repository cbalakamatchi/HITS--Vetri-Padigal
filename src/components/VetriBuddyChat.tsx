import React, { useEffect, useRef, useState } from 'react';
import { GraduationCap, Send, Trash2 } from 'lucide-react';
import { ChatMessage, EntryMode, PredictionReport, StreamId, SubjectMark } from '../types';
import {
  apiUrl,
  isStaticPagesWithoutBackend,
  LIVE_AI_APP_URL,
  readApiResponse,
} from '../utils/apiResponse';
import { buildStaticMentorReply } from '../utils/localExcelStore';

interface VetriBuddyChatProps {
  studentName?: string;
  stream: StreamId;
  entryMode: EntryMode;
  subjects: SubjectMark[];
  wholeObtained: number;
  wholeMax: number;
  prediction: PredictionReport | null;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  queuedPrompt?: string | null;
  onClearQueuedPrompt?: () => void;
  compact?: boolean;
}

const SUGGESTED_PROMPTS = [
  'How can I boost my lowest subject by 15 marks?',
  'Create a 7-day revision timetable for me',
  'Which college degrees match my predicted score?',
  'Give me quick exam writing tips to avoid silly mistakes',
];

export const VetriBuddyChat: React.FC<VetriBuddyChatProps> = ({
  studentName = 'Student',
  stream,
  entryMode,
  subjects,
  wholeObtained,
  wholeMax,
  prediction,
  messages,
  onMessagesChange,
  queuedPrompt,
  onClearQueuedPrompt,
  compact = false,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessageText = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const updatedHistory = [...messages, userMsg];
    onMessagesChange(updatedHistory);
    setInput('');

    if (isStaticPagesWithoutBackend()) {
      const replyText = buildStaticMentorReply({
        question: trimmed,
        studentName,
        stream,
        entryMode,
        subjects,
        wholeObtained,
        wholeMax,
        prediction,
      });
      const botMsg: ChatMessage = {
        id: `b-${Date.now() + 1}`,
        role: 'assistant',
        text: replyText,
        timestamp: new Date().toISOString(),
      };
      onMessagesChange([...updatedHistory, botMsg]);
      return;
    }

    setSending(true);

    try {
      const prevTotal =
        entryMode === 'subject'
          ? subjects.reduce((a, b) => a + b.obtained, 0)
          : wholeObtained;
      const prevMax =
        entryMode === 'subject'
          ? subjects.reduce((a, b) => a + b.max, 0)
          : wholeMax;

      const res = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          messages: messages.map((m) => ({ role: m.role, text: m.text })),
          studentContext: {
            studentName,
            stream,
            previousTotal: prevTotal,
            previousMax: prevMax,
            previousPercent: prevMax > 0 ? ((prevTotal / prevMax) * 100).toFixed(1) : '0',
            predictedTotal: prediction?.predictedTotal,
            predictedMax: prediction?.predictedMax,
            predictedPercent: prediction?.predictedPercent,
            subjects: entryMode === 'subject' ? subjects : [],
          },
        }),
      });
      const parsed = await readApiResponse<{ reply: string }>(res);
      if (!parsed.ok || !parsed.data) {
        setErrorMsg(parsed.errorMessage || 'Vetri Buddy is unavailable right now.');
        return;
      }
      const data = parsed.data;

      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      onMessagesChange([...updatedHistory, botMsg]);
    } catch {
      setErrorMsg('Network error reaching Vetri Buddy.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (queuedPrompt) {
      sendMessageText(queuedPrompt);
      onClearQueuedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageText(input);
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden ${
        compact ? 'h-[520px]' : 'h-[640px]'
      }`}
    >
      {/* Chat Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
            {!avatarFailed ? (
              <img
                src="./src/assets/images/vetri_mentor_avatar_1796129803619.jpg"
                alt="Vetri Buddy Academic Mentor Avatar"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <GraduationCap className="w-6 h-6 text-blue-800" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Vetri Buddy</h3>
            <p className="text-xs text-slate-600">
              Study Coach · Aware of {studentName}’s marks &amp; goals
            </p>
          </div>
        </div>

        <div className={`flex items-center gap-2 shrink-0 ${compact ? 'pr-8' : ''}`}>
          {isStaticPagesWithoutBackend() && (
            <a
              href={LIVE_AI_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 underline whitespace-nowrap"
            >
              Gemini AI App &rarr;
            </a>
          )}
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() =>
                onMessagesChange([
                  {
                    id: 'welcome-reset',
                    role: 'assistant',
                    text: `Hi ${studentName}! Ready for a fresh start. Ask me about your marks, study timetable, or tricky subjects!`,
                    timestamp: new Date().toISOString(),
                  },
                ])
              }
              className="px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-blue-800 text-white rounded-br-sm'
                  : 'bg-slate-100 text-slate-900 rounded-bl-sm border border-slate-200/70'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-slate-100 border border-slate-200/70 text-slate-600 rounded-2xl rounded-bl-sm px-4 py-3 text-xs font-mono">
              Vetri Buddy is preparing your advice...
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 space-y-1.5"
          >
            <div>{errorMsg}</div>
            {isStaticPagesWithoutBackend() && (
              <a
                href={LIVE_AI_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-semibold text-blue-800 underline hover:text-blue-950"
              >
                Open Live AI Studio App &rarr;
              </a>
            )}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2 overflow-x-auto">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessageText(prompt)}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Vetri Buddy about marks, study plans, or tough topics..."
          className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="px-4 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
};
