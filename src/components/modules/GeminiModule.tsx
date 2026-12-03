import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  ExternalLink,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { geminiClient, ChatMessage, HealthCheckResponse } from '../../services/gemini';
import { audioFX } from '../../services/audio';

const QUICK_PROMPTS = [
  'Explain Projectile Motion formulas and maximum height derivation (Class 11 Physics)',
  'Help me understand Bohr’s Atomic Model and Quantum numbers (Class 11 Chemistry)',
  'Prove trigonometric identity: sin(A+B) = sinA cosB + cosA sinB (Class 11 Math)',
  'Class 12 PE: Explain Knockout Tournament fixture calculation and Bye formula',
  'Class 12 AI: How does Computer Vision utilize Convolutional Neural Networks (CNNs)?',
  'Class 12 Fine Arts: Analyze the composition of Maru Ragini and Bani Thani miniature paintings',
  'What is Price Elasticity of Demand and how is it calculated? (Class 11 Eco)',
  'Explain Newton’s Third Law with practical real-life examples',
];

export const GeminiModule: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => geminiClient.getLocalHistory());
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [serverHealth, setServerHealth] = useState<HealthCheckResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    geminiClient.checkHealth().then(setServerHealth);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputPrompt;
    if (!text.trim() || isLoading) return;

    audioFX.playClick();
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: text.trim(),
      timestamp: Date.now(),
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    geminiClient.saveLocalHistory(updated);
    setInputPrompt('');
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const reply = await geminiClient.sendPrompt(text.trim(), messages);
      const modelMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'model',
        text: reply,
        timestamp: Date.now(),
      };
      const finalHistory = [...updated, modelMsg];
      setMessages(finalHistory);
      geminiClient.saveLocalHistory(finalHistory);
      audioFX.playSuccess();
    } catch (err: any) {
      console.error(err);
      setErrorMessage(
        err.message ||
          'Unable to reach NEXSOLVE backend. Verify server configuration or use the external study link.'
      );
      audioFX.playError();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (!window.confirm('Clear NEXSOLVE conversation history?')) return;
    audioFX.playClick();
    geminiClient.clearLocalHistory();
    setMessages([
      {
        id: 'msg-reset',
        role: 'model',
        text: 'Conversation history cleared. NEXSOLVE is ready for new Class 11 questions.',
        timestamp: Date.now(),
      },
    ]);
  };

  const handleOpenOfficialGemini = () => {
    audioFX.playClick();
    window.open('https://gemini.google.com', '_blank', 'noopener,noreferrer');
  };

  const isConfigured = Boolean(serverHealth?.geminiConfigured);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-xs font-bold uppercase">
              MODULE 08
            </span>
            <span className="text-xs font-mono-code text-[#9c968a]">ACADEMIC COPILOT</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-hud text-[#f3efe6] mt-1">
            NEXSOLVE — ACADEMIC SOLVER
          </h2>
          <p className="text-xs sm:text-sm text-[#c9c2b6] font-sans mt-0.5">
            Syllabus tutoring • Step-by-step math derivations • Concept clarifications
          </p>
        </div>

        {/* External Companion Action */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenOfficialGemini}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#153929] to-[#1f4f39] hover:from-[#1f4f39] hover:to-[#2d6a4f] border border-[#c9a24d]/45 text-[#f3efe6] font-hud text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#e0be6f]" />
            <span>OPEN WEB STUDY LINK</span>
            <ExternalLink className="w-3.5 h-3.5 ml-0.5 text-[#c9a24d]" />
          </button>
        </div>
      </div>

      {/* Backend Status Notice Banner if Not Configured */}
      {!isConfigured && (
        <div className="p-4 rounded-xl bg-[#171a1c]/85 border border-[#c9a24d]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono-code">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#c9a24d] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#f3efe6]">Server-side GEMINI_API_KEY:</strong>{' '}
              <span className="text-[#c9c2b6]">
                To activate in-app NEXSOLVE chat, configure <code className="text-[#e0be6f]">GEMINI_API_KEY</code> in server environment settings.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Prompts Carousel */}
      <div className="space-y-1.5 min-w-0 max-w-full">
        <div className="text-[11px] font-mono-code text-[#c9a24d] uppercase font-bold">
          Quick Study Prompts
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:overflow-x-auto pb-1 scrollbar-none max-w-full">
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(prompt)}
              className="px-3 py-1.5 rounded-lg bg-[#111315]/90 hover:bg-[#153929]/70 border border-[#789c80]/25 hover:border-[#c9a24d]/50 text-[#e2dcd0] hover:text-[#e0be6f] text-xs font-sans text-left sm:whitespace-nowrap max-w-full transition cursor-pointer"
            >
              ⚡ {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="rounded-2xl jarvis-panel border border-[#789c80]/30 overflow-hidden flex flex-col h-[520px] min-w-0 max-w-full">
        {/* Chat Header */}
        <div className="px-3 sm:px-4 py-3 border-b border-[#789c80]/20 bg-[#0b0d0e]/90 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bot className="w-4 h-4 text-[#c9a24d] shrink-0" />
            <span className="font-hud font-bold text-xs text-[#f3efe6] uppercase tracking-wider truncate">
              NEXSOLVE ACADEMIC COPILOT
            </span>
          </div>

          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1 text-[11px] font-mono-code text-[#9c968a] hover:text-red-400 transition cursor-pointer shrink-0"
            title="Clear Chat History"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 min-w-0">
          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`flex gap-2.5 sm:gap-3 min-w-0 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-[#153929] border border-[#789c80]/40 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-[#e0be6f]" />
                  </div>
                )}

                <div
                  className={`p-3 sm:p-4 rounded-2xl max-w-[88%] sm:max-w-[85%] min-w-0 break-words overflow-x-auto text-xs sm:text-sm font-sans leading-relaxed ${
                    isUser
                      ? 'bg-[#c9a24d] text-[#050507] font-semibold rounded-tr-none shadow-md whitespace-pre-wrap'
                      : 'bg-[#171a1c]/95 border border-[#789c80]/25 text-[#f3efe6] rounded-tl-none shadow-md'
                  }`}
                >
                  {isUser ? (
                    m.text
                  ) : (
                    <div className="space-y-1.5">
                      {m.text.split('\n').map((line, lIdx) => {
                        let content = line;
                        let isHeading = false;
                        let isBullet = false;
                        let isNumbered = false;

                        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
                          isHeading = true;
                          content = line.replace(/^#+\s*/, '');
                        } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
                          isBullet = true;
                          content = line.trim().replace(/^[-*]\s*/, '');
                        } else if (/^\d+\.\s+/.test(line.trim())) {
                          isNumbered = true;
                          content = line.trim().replace(/^\d+\.\s*/, '');
                        }

                        const cleanedContent = content
                          .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 / $2')
                          .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
                          .replace(/\\pi/g, 'π')
                          .replace(/\\theta/g, 'θ')
                          .replace(/\\sum/g, 'Σ')
                          .replace(/\\approx/g, '≈')
                          .replace(/\\leq/g, '≤')
                          .replace(/\\geq/g, '≥')
                          .replace(/\\times/g, '×')
                          .replace(/\\div/g, '÷')
                          .replace(/\\alpha/g, 'α')
                          .replace(/\\beta/g, 'β');

                        const parts = cleanedContent.split(/(\*\*.*?\*\*)/g);

                        return (
                          <div
                            key={lIdx}
                            className={`${
                              isHeading
                                ? 'font-hud font-bold text-sm sm:text-base text-[#e0be6f] mt-3 mb-1'
                                : isBullet
                                ? 'pl-4 flex items-start gap-1.5 my-0.5'
                                : isNumbered
                                ? 'pl-4 my-0.5'
                                : 'my-0.5'
                            }`}
                          >
                            {isBullet && <span className="text-[#c9a24d] select-none">•</span>}
                            <span>
                              {parts.map((part, pIdx) => {
                                if (part.startsWith('**') && part.endsWith('**')) {
                                  return (
                                    <strong key={pIdx} className="text-[#f3efe6] font-bold">
                                      {part.slice(2, -2)}
                                    </strong>
                                  );
                                }
                                return part;
                              })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="w-7 h-7 rounded-lg bg-[#153929] border border-[#789c80]/40 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-[#e0be6f] animate-spin" />
              </div>
              <div className="p-3 rounded-xl bg-[#171a1c] border border-[#789c80]/25 text-xs font-mono-code text-[#b6cfb9]">
                NEXSOLVE is analyzing Class 11 syllabus...
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono-code flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0 break-words">
                <strong>Error:</strong> {errorMessage}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-2.5 sm:p-3 border-t border-[#789c80]/20 bg-[#0b0d0e]/90 flex items-center gap-2 min-w-0"
        >
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="Ask NEXSOLVE in Physics, Chemistry, Maths, Economics, English..."
            disabled={isLoading}
            className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 rounded-xl bg-[#171a1c] border border-[#789c80]/30 text-[#f3efe6] placeholder:text-[#9c968a] text-xs sm:text-sm outline-none focus:border-[#c9a24d] disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={isLoading || !inputPrompt.trim()}
            className="px-3.5 sm:px-5 py-2.5 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] disabled:opacity-40 text-[#050507] font-hud text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>SEND</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
