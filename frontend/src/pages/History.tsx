import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  History as HistoryIcon, 
  AlertCircle 
} from 'lucide-react';

interface InterviewItem {
  id: string;
  role: string;
  difficulty: string;
  question_type: string;
  status: string;
  overall_score: number | null;
  created_at: string;
}

export const History: React.FC = () => {
  const { apiFetch } = useAuth();

  const [history, setHistory] = useState<InterviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch('/interviews/history');
      setHistory(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not retrieve historical sessions.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-800 dark:text-slate-100 font-sans">Interview History</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Verify your previous mock interview attempts and analytics.</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main logs list */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
        {history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 font-bold">Target Position</th>
                  <th className="pb-3 font-bold">Parameters</th>
                  <th className="pb-3 font-bold">Conducted Date</th>
                  <th className="pb-3 font-bold">Status</th>
                  <th className="pb-3 font-bold text-right">Rating Score</th>
                  <th className="pb-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {history.map((session) => (
                  <tr key={session.id} className="text-sm">
                    <td className="py-3.5 font-bold text-slate-800 dark:text-slate-200">{session.role}</td>
                    <td className="py-3.5 text-slate-500 dark:text-slate-400 font-medium">
                      {session.difficulty} • {session.question_type}
                    </td>
                    <td className="py-3.5 text-slate-500 dark:text-slate-400 font-semibold">
                      {new Date(session.created_at).toLocaleDateString(undefined, { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </td>
                    <td className="py-3.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        session.status === 'completed' 
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
                          : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400'
                      }`}>
                        {session.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-extrabold text-slate-700 dark:text-slate-200">
                      {session.overall_score !== null ? `${session.overall_score}%` : 'N/A'}
                    </td>
                    <td className="py-3.5 text-right">
                      {session.status === 'completed' ? (
                        <Link 
                          to={`/feedback/${session.id}`}
                          className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors inline-block"
                        >
                          Feedback
                        </Link>
                      ) : (
                        <Link 
                          to="/interview"
                          state={{ sessionId: session.id }}
                          className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-xs font-bold text-white transition-colors inline-block"
                        >
                          Resume
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center">
            <HistoryIcon className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-500">No mock practice runs completed yet</h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">Select a role and begin practicing to generate logs.</p>
          </div>
        )}
      </div>
    </div>
  );
};
export default History;
