import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Bot, 
  User, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Send, 
  Timer, 
  ArrowRight, 
  Loader2, 
  AlertCircle
} from 'lucide-react';

interface QuestionDetails {
  id: number;
  question_text: string;
  order: number;
}

interface ChatMessage {
  sender: 'interviewer' | 'candidate';
  text: string;
  isFollowup?: boolean;
}

export const Interview: React.FC = () => {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Question states
  const [questions, setQuestions] = useState<any[]>([]);
  const [activeQuestion, setActiveQuestion] = useState<QuestionDetails | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0); // 0 to 4
  const [followupActive, setFollowupActive] = useState(false);
  
  // Chat / Reply
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [answerText, setAnswerText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Speech Synthesis (TTS)
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Speech Recognition (STT)
  const [isListening, setIsListening] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const recognitionRef = useRef<any>(null);
  
  // Timer settings (90 seconds per question part)
  const [timeLeft, setTimeLeft] = useState(90);
  const timerIntervalRef = useRef<any | null>(null);

  // Scroll anchor
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Resolve session ID
    const stateSessionId = location.state?.sessionId;
    if (stateSessionId) {
      setSessionId(stateSessionId);
      loadSessionDetails(stateSessionId);
    } else {
      // Look for ongoing interviews in history
      fetchRecentSession();
    }
    
    // Check Speech Recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setRecognitionSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';
      
      rec.onresult = (event: any) => {
        const text = event.results[event.results.length - 1][0].transcript;
        setAnswerText(prev => (prev ? prev + ' ' + text : text));
      };
      
      rec.onerror = (err: any) => {
        console.error("Speech recognition error:", err);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }

    return () => {
      stopSpeaking();
      stopTimer();
    };
  }, []);

  useEffect(() => {
    // Scroll chat to bottom
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  // Handle countdown timer
  useEffect(() => {
    if (timeLeft <= 0) {
      // Auto time-out behavior
      stopTimer();
      return;
    }
    
    // Clear old timer and restart
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => stopTimer();
  }, [timeLeft]);

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const resetTimer = () => {
    setTimeLeft(90);
  };

  const fetchRecentSession = async () => {
    try {
      setLoading(true);
      const history = await apiFetch('/interviews/history');
      const ongoing = history.find((s: any) => s.status === 'ongoing');
      if (ongoing) {
        setSessionId(ongoing.id);
        loadSessionDetails(ongoing.id);
      } else {
        // No active session found
        setLoading(false);
        setError("No active interview sessions found. Please set up a role first.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to retrieve ongoing sessions.");
      setLoading(false);
    }
  };

  const loadSessionDetails = async (sid: string) => {
    try {
      setLoading(true);
      const session = await apiFetch(`/interviews/${sid}`);
      setQuestions(session.questions);
      
      // Determine progress index
      // Find the first question without a saved answer
      let activeIndex = 0;
      let isFollowup = false;
      let activeFollowupText = '';
      
      const chatMessages: ChatMessage[] = [
        { sender: 'interviewer', text: "Hello! I am your AI Interviewer today. We will focus on your selected job role. Let's begin." }
      ];

      for (let idx = 0; idx < session.questions.length; idx++) {
        const q = session.questions[idx];
        
        // If question has been answered
        if (q.answer) {
          // Check if it's the raw answer or contains follow-ups
          const ansText = q.answer.user_answer || "";
          
          if (ansText.includes("[AI Follow-up]")) {
            // Both parts answered
            const parts = ansText.split("\n[AI Follow-up]: ");
            const originalAns = parts[0];
            const followupParts = parts[1].split("\n[Follow-up Answer]: ");
            const fQuestion = followupParts[0];
            const fAnswer = followupParts[1] || "";
            
            chatMessages.push({ sender: 'interviewer', text: q.question_text });
            chatMessages.push({ sender: 'candidate', text: originalAns });
            chatMessages.push({ sender: 'interviewer', text: fQuestion, isFollowup: true });
            chatMessages.push({ sender: 'candidate', text: fAnswer });
            
            activeIndex = idx + 1;
          } else {
            // First part answered, follow-up generated but unanswered
            chatMessages.push({ sender: 'interviewer', text: q.question_text });
            chatMessages.push({ sender: 'candidate', text: ansText });
            
            if (q.answer.interviewer_followup) {
              chatMessages.push({ sender: 'interviewer', text: q.answer.interviewer_followup, isFollowup: true });
              activeFollowupText = q.answer.interviewer_followup;
              activeIndex = idx;
              isFollowup = true;
            }
          }
        } else {
          // Completely unanswered
          activeIndex = idx;
          break;
        }
      }

      setQuestionIndex(activeIndex);
      setChatLog(chatMessages);
      setFollowupActive(isFollowup);
      
      if (activeIndex < session.questions.length) {
        const activeQ = session.questions[activeIndex];
        setActiveQuestion({
          id: activeQ.id,
          question_text: isFollowup ? activeFollowupText : activeQ.question_text,
          order: activeQ.order
        });
        
        // Trigger automatic TTS speaking on new active question if supported
        speakText(isFollowup ? activeFollowupText : activeQ.question_text);
      } else {
        // All questions finished
        setActiveQuestion(null);
      }
      
      resetTimer();
    } catch (err: any) {
      console.error(err);
      setError("Failed to load interview session questions.");
    } finally {
      setLoading(false);
    }
  };

  // Text to Speech
  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    // Choose professional english voice
    const voices = window.speechSynthesis.getVoices();
    const engVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) || voices.find(v => v.lang.startsWith('en'));
    if (engVoice) utterance.voice = engVoice;
    
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // Speech to Text
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSendAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAnswer = answerText.trim();
    if (!cleanAnswer || !sessionId || !activeQuestion) return;

    stopSpeaking();
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    setSubmitting(true);
    
    // Optimistic Chat append
    setChatLog(prev => [...prev, { sender: 'candidate', text: cleanAnswer }]);
    setAnswerText('');

    try {
      const activeQObject = questions[questionIndex];
      const res = await apiFetch(`/${sessionId}/answer/${activeQObject.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_answer: cleanAnswer })
      });

      if (res.followup) {
        // Received dynamic AI follow-up question
        setFollowupActive(true);
        setChatLog(prev => [...prev, { sender: 'interviewer', text: res.followup, isFollowup: true }]);
        
        setActiveQuestion({
          id: activeQObject.id,
          question_text: res.followup,
          order: activeQObject.order
        });
        
        speakText(res.followup);
        resetTimer();
      } else if (res.next_question) {
        // Move to the next core question in sequence
        const nextIdx = questionIndex + 1;
        setQuestionIndex(nextIdx);
        setFollowupActive(false);
        
        const nextQ = res.next_question;
        setChatLog(prev => [...prev, { sender: 'interviewer', text: nextQ.question_text }]);
        
        setActiveQuestion({
          id: nextQ.id,
          question_text: nextQ.question_text,
          order: nextQ.order
        });
        
        speakText(nextQ.question_text);
        resetTimer();
      } else if (res.is_finished) {
        // All questions and follow-ups finished
        setActiveQuestion(null);
        setChatLog(prev => [...prev, { sender: 'interviewer', text: "Thank you. We have completed all stages of this interview. Please press 'End & Generate Feedback' to review your diagnostic report." }]);
      }
    } catch (err: any) {
      console.error(err);
      setError("An error occurred while submitting your response. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndSession = async () => {
    if (!sessionId) return;
    
    setLoading(true);
    setError('');
    
    try {
      const summary = await apiFetch(`/${sessionId}/end`, {
        method: 'POST'
      });
      navigate(`/feedback/${summary.id}`);
    } catch (err: any) {
      console.error(err);
      setError("Failed to compile final feedback report. Try manually reloading.");
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 text-violet-600 animate-spin mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Analyzing Session Transcripts</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">Drafting technical scores and recommended resources...</p>
      </div>
    );
  }

  if (error && !sessionId) {
    return (
      <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Interview Room Closed</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">{error}</p>
        <button
          onClick={() => navigate('/roles')}
          className="mt-4 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm cursor-pointer"
        >
          Setup New Role
        </button>
      </div>
    );
  }

  // Progress percentage (out of 5 questions, treating each half as 10% progress)
  const baseProgress = (questionIndex / 5) * 100;
  const progressPercent = Math.min(100, baseProgress + (followupActive ? 10 : 0));

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col justify-between">
      
      {/* Session Header */}
      <div className="pb-4 border-b border-slate-200/55 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-50 dark:bg-violet-950/30 text-[10px] font-bold text-violet-600 dark:text-violet-400 border border-violet-100 dark:border-violet-900/40 uppercase tracking-wide">
            Live Room
          </span>
          <h2 className="text-lg font-black text-slate-800 dark:text-slate-200 mt-1">AI Mock Interview Room</h2>
        </div>

        {/* Timer Ring/Indicator */}
        {activeQuestion && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/50 dark:border-slate-800">
            <Timer className={`w-4 h-4 ${timeLeft < 15 ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`} />
            <span className={`text-sm font-bold ${timeLeft < 15 ? 'text-rose-500 font-black' : ''}`}>
              {timeLeft}s
            </span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 dark:bg-slate-900 h-1.5 overflow-hidden">
        <div 
          className="bg-gradient-to-r from-violet-600 to-indigo-600 h-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Chat bubbles container */}
      <div className="flex-1 overflow-y-auto py-6 space-y-4 px-1 scroll-smooth">
        {chatLog.map((msg, idx) => {
          const isInterviewer = msg.sender === 'interviewer';
          return (
            <div 
              key={idx} 
              className={`flex gap-3 max-w-[85%] ${isInterviewer ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Profile Icon */}
              <div className={`w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center shadow-sm ${
                isInterviewer 
                  ? 'bg-violet-600 text-white' 
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {isInterviewer ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
              </div>

              {/* Message Bubble */}
              <div className={`p-4 rounded-3xl text-sm font-semibold leading-relaxed shadow-sm ${
                isInterviewer 
                  ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200/40 dark:border-slate-800/40 rounded-tl-none' 
                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-tr-none'
              }`}>
                {msg.isFollowup && (
                  <span className="block text-[10px] font-bold text-violet-500 uppercase tracking-wider mb-1">
                    AI Interviewer Follow-up
                  </span>
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>
              </div>
            </div>
          );
        })}
        
        {submitting && (
          <div className="flex gap-3 mr-auto max-w-[85%]">
            <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-800/40 rounded-tl-none flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-violet-600 animate-spin" />
              <span className="text-xs font-semibold text-slate-400">Interviewer is formulating follow-up...</span>
            </div>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Input reply form or End action panel */}
      <div className="pt-4 border-t border-slate-200/55 dark:border-slate-800">
        {activeQuestion ? (
          <form onSubmit={handleSendAnswer} className="space-y-3">
            
            {/* Display active question panel */}
            <div className="p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/10 border border-violet-100/40 dark:border-violet-900/20 flex items-center justify-between gap-4">
              <div className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                <span className="text-violet-500 font-extrabold mr-1">Active Prompt:</span>
                {activeQuestion.question_text}
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => speakText(activeQuestion.question_text)}
                  className={`p-2 rounded-xl border border-slate-200/50 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer ${
                    isSpeaking ? 'bg-violet-100 text-violet-600 dark:bg-violet-950' : ''
                  }`}
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="p-2 rounded-xl border border-slate-200/50 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-500 cursor-pointer"
                    title="Stop synthesis"
                  >
                    <VolumeX className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Input elements */}
            <div className="flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={
                    isListening 
                      ? "Listening... speak clearly into your microphone..." 
                      : "Type your answer details here (min 15 words for higher score matches)..."
                  }
                  rows={2}
                  className="w-full pl-4 pr-12 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 bg-transparent text-sm font-semibold transition-all resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendAnswer(e);
                    }
                  }}
                  required
                />
                
                {/* Voice Input STT */}
                {recognitionSupported && (
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`absolute bottom-3 right-3 p-2 rounded-xl text-slate-400 hover:text-slate-600 transition-colors cursor-pointer ${
                      isListening ? 'bg-rose-500 text-white hover:text-white animate-pulse' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title={isListening ? "Stop listening" : "Speech to text input"}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !answerText.trim()}
                className="p-4 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-md shadow-violet-500/10 cursor-pointer transition-all disabled:opacity-40"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        ) : (
          /* End panel if questions are finished */
          <div className="p-6 rounded-3xl bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-200/30 dark:border-emerald-900/30 text-center space-y-4">
            <h3 className="text-base font-black text-slate-800 dark:text-slate-200">Interview Completed!</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto font-medium">
              We have recorded your detailed text transcripts. Let's send the transcript to the AI module to calculate your diagnostic report card.
            </p>
            <button
              onClick={handleEndSession}
              className="px-8 py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md cursor-pointer transition-all inline-flex items-center gap-2"
            >
              End & Generate Feedback
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default Interview;
