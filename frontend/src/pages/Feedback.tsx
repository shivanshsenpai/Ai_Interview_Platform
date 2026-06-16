import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  ThumbsUp, 
  ThumbsDown, 
  Compass, 
  Download, 
  Copy, 
  Check, 
  BookOpen, 
  AlertCircle, 
  Loader2, 
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Bookmark
} from 'lucide-react';

interface Resource {
  title: string;
  url: string;
}

interface QuestionEvaluation {
  question: string;
  answer: string;
  score: number;
  grammar_feedback: string;
  accuracy_feedback: string;
  better_answer: string;
}

interface FeedbackReport {
  overall_score: number;
  technical_accuracy_score: number;
  communication_score: number;
  grammar_score: number;
  confidence_score: number;
  role_fit_score: number;
  strengths: string[];
  weak_areas: string[];
  missing_keywords: string[];
  question_evaluations: QuestionEvaluation[];
  suggested_improvements: string[];
  recommended_learning_topics: string[];
  recommended_free_resources: Resource[];
}

export const Feedback: React.FC = () => {
  const { apiFetch } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [session, setSession] = useState<any>(null);
  const [report, setReport] = useState<FeedbackReport | null>(null);
  
  // UX triggers
  const [copied, setCopied] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0); // Expand 1st question by default

  useEffect(() => {
    if (id) {
      fetchFeedbackReport(id);
    }
  }, [id]);

  const fetchFeedbackReport = async (sid: string) => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch(`/interviews/${sid}`);
      setSession(data);
      if (data.feedback_report) {
        setReport(JSON.parse(data.feedback_report));
      } else {
        setError("Feedback report data is empty for this session.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not retrieve feedback records.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReport = () => {
    if (!report) return;
    
    const summaryText = `
AI INTERVIEW REPORT SUMMARY: ${session?.role}
Overall Score: ${report.overall_score}/100
Technical Accuracy: ${report.technical_accuracy_score}/100
Communication: ${report.communication_score}/100
Grammar Score: ${report.grammar_score}/100

STRENGTHS:
${report.strengths.map(s => `- ${s}`).join('\n')}

WEAK AREAS:
${report.weak_areas.map(w => `- ${w}`).join('\n')}

IMPROVEMENTS SUGGESTED:
${report.suggested_improvements.map(i => `- ${i}`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 text-violet-600 animate-spin mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Compiling Report Metrics</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">Aggregating grammar accuracy, missing keywords, and learning resources...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Feedback Unavailable</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">{error}</p>
        <button
          onClick={() => navigate('/history')}
          className="mt-4 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm cursor-pointer"
        >
          View History
        </button>
      </div>
    );
  }

  const scores = [
    { name: 'Technical', val: report.technical_accuracy_score, color: 'bg-indigo-500' },
    { name: 'Communication', val: report.communication_score, color: 'bg-emerald-500' },
    { name: 'Grammar', val: report.grammar_score, color: 'bg-violet-500' },
    { name: 'Confidence', val: report.confidence_score, color: 'bg-amber-500' },
    { name: 'Role Fit', val: report.role_fit_score, color: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-8 print:p-0 print:bg-white print:text-black">
      
      {/* Action Navbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="flex gap-2">
          <button
            onClick={handleCopyReport}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied!" : "Copy Summary"}
          </button>
          
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs shadow-sm hover:opacity-90 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Print / PDF Report
          </button>
        </div>
      </div>

      {/* Main Score Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xl shadow-violet-500/10">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="space-y-2 text-center sm:text-left z-10">
          <span className="text-[10px] font-black uppercase tracking-widest text-violet-100 bg-white/10 px-3 py-1 rounded-full border border-white/10">
            Practice Result Card
          </span>
          <h1 className="text-3xl font-black tracking-tight">{session?.role}</h1>
          <p className="text-sm text-violet-100 font-medium">
            Session conducted on {new Date(session?.created_at).toLocaleDateString()} • {session?.difficulty} Level
          </p>
        </div>

        {/* Big Overall Score Circle */}
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-white/20 bg-white/10 flex flex-col items-center justify-center shadow-inner z-10 shrink-0 select-none animate-pulse-subtle">
          <span className="text-xs font-extrabold text-violet-100 tracking-wider">OVERALL</span>
          <span className="text-3xl sm:text-4xl font-black mt-0.5">{report.overall_score}%</span>
        </div>
      </div>

      {/* Sub-Scores Panel Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {scores.map((sc, idx) => (
          <div key={idx} className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 text-center">
            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">{sc.name}</span>
            <span className="text-2xl font-black mt-1.5 block text-slate-800 dark:text-slate-100">{sc.val}%</span>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
              <div className={`${sc.color} h-full`} style={{ width: `${sc.val}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Strengths, Weaknesses, Improvements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Strengths Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-4">
            <ThumbsUp className="w-5 h-5 text-emerald-500" />
            Key Strengths
          </h3>
          <ul className="space-y-3">
            {report.strengths.map((item, idx) => (
              <li key={idx} className="text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weak Areas Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-4">
            <ThumbsDown className="w-5 h-5 text-amber-500" />
            Areas for Focus
          </h3>
          <ul className="space-y-3">
            {report.weak_areas.map((item, idx) => (
              <li key={idx} className="text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Recommended Action Items */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-4">
            <Compass className="w-5 h-5 text-violet-500" />
            Action Plan
          </h3>
          <ul className="space-y-3">
            {report.suggested_improvements.map((item, idx) => (
              <li key={idx} className="text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-violet-500 mt-1.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Missing Keywords & Learning Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Missing Keywords */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-4">Missing Skill Keywords</h3>
          <div className="flex flex-wrap gap-2">
            {report.missing_keywords.map((kw, idx) => (
              <span 
                key={idx}
                className="px-3.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-600 dark:text-slate-400 border border-slate-200/40 dark:border-slate-800/40"
              >
                {kw}
              </span>
            ))}
            {report.missing_keywords.length === 0 && (
              <span className="text-xs text-slate-400">All matched keywords detected!</span>
            )}
          </div>
        </div>

        {/* Learning Resources */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-violet-500" />
            Free Learning Resources
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {report.recommended_free_resources.map((res, idx) => (
              <a 
                key={idx}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-800 hover:border-violet-500/50 hover:bg-slate-50 dark:hover:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-2 group cursor-pointer"
              >
                <Bookmark className="w-4 h-4 text-violet-500" />
                <span className="group-hover:underline truncate">{res.title}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Question by Question Evaluation Accordion */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 space-y-6">
        <div>
          <h3 className="text-lg font-black text-slate-800 dark:text-slate-200">Question-by-Question Diagnostics</h3>
          <p className="text-xs text-slate-400 font-medium">Detailed grading and optimized suggestions for each answered question</p>
        </div>

        <div className="space-y-4">
          {report.question_evaluations.map((evalItem, idx) => {
            const isExpanded = expandedIndex === idx;
            return (
              <div 
                key={idx}
                className="rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors"
              >
                {/* Accordion Trigger */}
                <button
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left bg-slate-50/50 dark:bg-slate-950/20 hover:bg-slate-50 dark:hover:bg-slate-950/50 cursor-pointer"
                >
                  <div className="flex-1 pr-4">
                    <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest">
                      Question {idx + 1} • Score: {evalItem.score}%
                    </span>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">{evalItem.question}</h4>
                  </div>
                  {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                </button>

                {/* Accordion Content */}
                {isExpanded && (
                  <div className="p-6 space-y-5 border-t border-slate-100 dark:border-slate-800">
                    
                    {/* Candidate Answer */}
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Your Response</span>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed mt-1 bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-900/40 whitespace-pre-wrap">
                        {evalItem.answer}
                      </p>
                    </div>

                    {/* AI Diagnostics details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="p-4 rounded-xl bg-amber-50/20 dark:bg-amber-950/5 border border-amber-200/20 dark:border-amber-900/10">
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Grammar Review</span>
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed mt-1.5">{evalItem.grammar_feedback}</p>
                      </div>

                      <div className="p-4 rounded-xl bg-indigo-50/20 dark:bg-indigo-950/5 border border-indigo-200/20 dark:border-indigo-900/10">
                        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">Accuracy Review</span>
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed mt-1.5">{evalItem.accuracy_feedback}</p>
                      </div>
                    </div>

                    {/* Optimised Answer suggestion */}
                    <div className="pt-1">
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider">Recommended Model Answer</span>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 bg-emerald-50/10 dark:bg-emerald-950/10 p-4 rounded-xl border border-emerald-200/20 dark:border-emerald-900/10">
                        {evalItem.better_answer}
                      </p>
                    </div>

                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
    </div>
  );
};
export default Feedback;
