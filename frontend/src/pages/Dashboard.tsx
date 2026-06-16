import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';
import { 
  Trophy, 
  Flame, 
  FileCheck, 
  ChevronRight, 
  Award, 
  TrendingUp, 
  Play, 
  AlertCircle,
  HelpCircle
} from 'lucide-react';

interface ScorePoint {
  date: string;
  score: number;
}

interface InterviewItem {
  id: string;
  role: string;
  difficulty: string;
  question_type: string;
  status: string;
  overall_score: number | null;
  created_at: string;
}

interface DashboardStats {
  total_interviews: number;
  latest_score: number | null;
  score_trend: ScorePoint[];
  weak_topics: string[];
  strong_topics: string[];
  recommended_practice_areas: string[];
  resume_skill_match_percentage: number;
  history: InterviewItem[];
}

export const Dashboard: React.FC = () => {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch('/dashboard');
      setStats(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        {/* Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
        {/* Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-3xl lg:col-span-2" />
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Dashboard Unreachable</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">{error}</p>
        <button
          onClick={fetchStats}
          className="mt-4 px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const hasChartData = stats && stats.score_trend && stats.score_trend.length > 0;

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-800 dark:text-slate-100">Performance Workspace</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Analyze your interview attempts and tracking improvements.</p>
        </div>
        <button
          onClick={() => navigate('/roles')}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-md shadow-violet-500/10 transition-all cursor-pointer"
        >
          <Play className="w-4 h-4 fill-white" />
          Start New Practice
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric 1 */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Practice Runs</span>
            <h3 className="text-3xl font-black mt-1 text-slate-800 dark:text-slate-100">{stats?.total_interviews}</h3>
            <p className="text-xs text-slate-500 mt-2 font-medium">Completed session attempts</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shadow-sm">
            <Trophy className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Latest Score</span>
            <h3 className="text-3xl font-black mt-1 text-slate-800 dark:text-slate-100">
              {stats?.latest_score !== null ? `${stats?.latest_score}%` : 'N/A'}
            </h3>
            <p className="text-xs text-slate-500 mt-2 font-medium">
              {stats?.latest_score !== null ? 'Overall score rating' : 'Complete 1st run to score'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/20 text-amber-500 dark:text-amber-400 flex items-center justify-center shadow-sm">
            <Flame className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Resume Completeness</span>
            <h3 className="text-3xl font-black mt-1 text-slate-800 dark:text-slate-100">
              {stats?.resume_skill_match_percentage}%
            </h3>
            <div className="w-32 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all" 
                style={{ width: `${stats?.resume_skill_match_percentage || 0}%` }}
              />
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-sm">
            <FileCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Charts & History Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recharts Chart Block */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-black text-slate-800 dark:text-slate-200">Score Trend Curve</h3>
              <p className="text-xs text-slate-400 font-medium">Tracking improvement over session timeline</p>
            </div>
            <TrendingUp className="w-5 h-5 text-violet-500" />
          </div>

          <div className="h-64 w-full">
            {hasChartData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.score_trend} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:hidden" />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" className="hidden dark:block" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '16px', 
                      background: 'rgba(15, 23, 42, 0.9)', 
                      border: 'none', 
                      color: '#fff',
                      fontSize: '12px'
                    }} 
                  />
                  <Area type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreColor)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <HelpCircle className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
                <h4 className="text-sm font-bold text-slate-500">No score history records yet</h4>
                <p className="text-xs text-slate-400 max-w-xs mt-1">Take your first mock practice run to generate analytics.</p>
              </div>
            )}
          </div>
        </div>

        {/* Strengths & Weak Areas Panel */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 flex flex-col gap-6 justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-200">AI Diagnostic Review</h3>
            <p className="text-xs text-slate-400 font-medium">Aggregated skills and improvement lists</p>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto max-h-[16rem]">
            {stats?.total_interviews === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-6">
                <Award className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                <h4 className="text-xs font-bold text-slate-500">Diagnostic summary empty</h4>
                <p className="text-[11px] text-slate-400 px-2 mt-1">Complete a practice session for custom skill reviews.</p>
              </div>
            ) : (
              <>
                <div>
                  <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">Key Strengths</h4>
                  <ul className="space-y-1.5">
                    {stats?.strong_topics.map((item, idx) => (
                      <li key={idx} className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <hr className="border-slate-100 dark:border-slate-800" />

                <div>
                  <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-2">Focus Areas</h4>
                  <ul className="space-y-1.5">
                    {stats?.weak_topics.map((item, idx) => (
                      <li key={idx} className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* History Grid Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-200">Recent Interview Logs</h3>
            <p className="text-xs text-slate-400 font-medium">Verify historical session records</p>
          </div>
          <Link to="/history" className="text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 flex items-center gap-0.5">
            View All History
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats?.history && stats.history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 font-bold">Target Role</th>
                  <th className="pb-3 font-bold">Parameters</th>
                  <th className="pb-3 font-bold">Status</th>
                  <th className="pb-3 font-bold text-right">Rating Score</th>
                  <th className="pb-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {stats.history.map((session) => (
                  <tr key={session.id} className="text-sm">
                    <td className="py-3.5 font-bold text-slate-800 dark:text-slate-200">{session.role}</td>
                    <td className="py-3.5 text-slate-500 dark:text-slate-400 font-medium">
                      {session.difficulty} • {session.question_type}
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
          <div className="py-10 text-center">
            <HelpCircle className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-500">No mock practice runs completed yet</h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">Get started by selecting your target role and configuring questions.</p>
          </div>
        )}
      </div>
    </div>
  );
};
export default Dashboard;
