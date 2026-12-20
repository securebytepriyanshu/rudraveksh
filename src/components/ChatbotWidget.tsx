import { MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';
import { MOTION_EASE } from '../utils/motionPresets';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const STARTER_PROMPTS = [
  'How does RUDRAVEKSH analyze an APK?',
  'Which Android permissions are highest risk?',
  'How do banking trojans abuse Accessibility?',
  'Explain static DEX vs dynamic sandbox',
];

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to RUDRAVEKSH Intelligence. Ask me about Android APK analysis, suspicious permissions, malware families, or how our pipeline inspects threats.',
    },
  ]);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open]);

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setError('');
    if (!textToSend) setInput('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Failed to get response.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to assistant.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setError('');
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Welcome to RUDRAVEKSH Intelligence. Ask me about Android APK analysis, suspicious permissions, malware families, or how our pipeline inspects threats.',
      },
    ]);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open && (
          <motion.div
            role="region"
            aria-label="RUDRAVEKSH Security Assistant"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            className="mb-3 flex h-[480px] max-h-[75vh] w-[min(390px,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-red-500/45 bg-[#0b0507] shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_32px_rgba(220,38,38,0.22)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-red-950/70 bg-gradient-to-r from-[#17080d] to-[#0d0507] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/45 bg-[#19070b] p-1 shadow-[0_0_12px_rgba(220,38,38,0.3)]">
                  <img
                    src={ARTWORK_ASSETS.trishulLogo}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="leading-tight">
                  <p className="font-display text-sm font-bold tracking-wide text-white">
                    RUDRAVEKSH Assistant
                  </p>
                  <p className="text-[11px] text-stone-400">Android Threat Advisor</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-red-950/50 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-red-950/50 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-red-700 to-red-600 text-white shadow-sm'
                        : 'border border-red-900/40 bg-[#14090c] text-stone-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {messages.length === 1 && !loading && (
                <div className="pt-1">
                  <p className="mb-2 text-[11px] font-medium text-stone-400">
                    Quick questions:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-lg border border-red-900/40 bg-[#12070a] px-3 py-2 text-left text-xs text-stone-300 transition-colors hover:border-red-500/50 hover:bg-red-950/35 hover:text-white"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-xl border border-red-900/40 bg-[#14090c] px-3.5 py-2.5 text-xs text-red-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400 [animation-delay:300ms]" />
                    <span className="ml-1">Analyzing threat query</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-500/45 bg-red-950/40 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="border-t border-red-950/70 bg-[#080405] p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  maxLength={1000}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about APK threats or permissions..."
                  disabled={loading}
                  className="flex-1 rounded-lg border border-red-900/45 bg-[#14090c] px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 transition-colors focus:border-red-500 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-r from-red-700 to-red-500 text-white transition-transform hover:scale-[1.03] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher */}
      <motion.button
        type="button"
        whileHover={{ y: -2, scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close security assistant' : 'Open security assistant'}
        className="ml-auto flex h-11 w-11 items-center justify-center rounded-full border border-red-400/50 bg-gradient-to-r from-red-700 via-red-600 to-red-500 p-0 text-xs font-semibold text-white shadow-[0_8px_30px_rgba(220,38,38,0.5)] sm:h-auto sm:w-auto sm:gap-2.5 sm:px-4 sm:py-3"
      >
        {open ? <X className="h-5 w-5 sm:h-4 sm:w-4" /> : <MessageSquare className="h-5 w-5 sm:h-4 sm:w-4" />}
        <span className="hidden whitespace-nowrap sm:inline">
          {open ? 'Close Chat' : 'Ask Rudraveksh'}
        </span>
      </motion.button>
    </div>
  );
}