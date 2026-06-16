import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Briefcase, 
  Settings, 
  HelpCircle, 
  ArrowRight, 
  Bot, 
  Code, 
  ShieldAlert, 
  Users, 
  Compass, 
  Loader2
} from 'lucide-react';

export const Roles: React.FC = () => {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionType, setQuestionType] = useState('Technical');
  
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/roles');
      setRoles(data);
      if (data.length > 0) {
        setSelectedRole(data[0]);
      }
    } catch (err) {
      console.error(err);
      // Fallback local list if backend fails to answer
      const localRoles = ["Frontend Developer", "Java Developer", "Python Developer", "Full Stack Developer", "Data Analyst", "HR Interview", "UPSC Personality Interview", "Cybersecurity Analyst", "Salesforce Developer"];
      setRoles(localRoles);
      setSelectedRole(localRoles[0]);
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    const finalRole = selectedRole === 'Custom' ? customRole.trim() : selectedRole;
    if (selectedRole === 'Custom' && !customRole) {
      setError("Please write a custom role title first.");
      return;
    }
    
    setStarting(true);
    setError('');
    
    try {
      const session = await apiFetch('/interviews/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: finalRole,
          difficulty,
          question_type: questionType
        })
      });
      
      // Navigate to interview page and pass session ID in state
      navigate('/interview', { state: { sessionId: session.id } });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to initialize interview session.");
    } finally {
      setStarting(false);
    }
  };

  // Helper to map role names to Lucide icons
  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case 'Frontend Developer':
      case 'Python Developer':
      case 'Java Developer':
      case 'Full Stack Developer':
      case 'Salesforce Developer':
        return Code;
      case 'Data Analyst':
        return Compass;
      case 'Cybersecurity Analyst':
        return ShieldAlert;
      case 'HR Interview':
        return Users;
      default:
        return Briefcase;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  const difficulties = ["Easy", "Medium", "Hard"];
  const questionTypes = ["Technical", "HR", "Behavioral", "Resume-based", "Project-based"];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-800 dark:text-slate-100 font-sans">Practice Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Configure your interviewer details to fit your schedule.</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Roles list */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Compass className="w-5 h-5 text-violet-500" />
            1. Select Target Job Role
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {roles.map((role) => {
              const Icon = getRoleIcon(role);
              const isSelected = selectedRole === role;
              return (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`p-5 rounded-3xl border text-left transition-all duration-200 cursor-pointer ${
                    isSelected 
                      ? 'bg-gradient-to-tr from-violet-600 to-indigo-600 border-transparent text-white shadow-lg shadow-violet-500/15 scale-[1.01]' 
                      : 'bg-white dark:bg-slate-900 border-slate-200/50 dark:border-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-violet-500/50'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-sm ${
                    isSelected ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800'
                  }`}>
                    <Icon className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                  </div>
                  <h4 className="font-extrabold text-sm">{role}</h4>
                  <p className={`text-xs mt-1 font-medium ${isSelected ? 'text-violet-100' : 'text-slate-400'}`}>
                    Practice interview questions customized for {role} roles.
                  </p>
                </button>
              );
            })}

            {/* Custom Input Option */}
            <button
              onClick={() => setSelectedRole('Custom')}
              className={`p-5 rounded-3xl border text-left transition-all duration-200 cursor-pointer ${
                selectedRole === 'Custom'
                  ? 'bg-gradient-to-tr from-violet-600 to-indigo-600 border-transparent text-white shadow-lg shadow-violet-500/15 scale-[1.01]' 
                  : 'bg-white dark:bg-slate-900 border-slate-200/50 dark:border-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-violet-500/50'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-sm ${
                selectedRole === 'Custom' ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800'
              }`}>
                <Settings className={`w-5 h-5 ${selectedRole === 'Custom' ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
              </div>
              <h4 className="font-extrabold text-sm">Custom Role</h4>
              <p className={`text-xs mt-1 font-medium ${selectedRole === 'Custom' ? 'text-violet-100' : 'text-slate-400'}`}>
                Type in any job position title or specialized role description.
              </p>
            </button>
          </div>

          {/* Custom input panel */}
          {selectedRole === 'Custom' && (
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 animate-pulse-subtle">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Custom Job Title</label>
              <input 
                type="text" 
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="e.g. Senior DevOps Engineer or Machine Learning Lead"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 bg-transparent text-sm font-semibold transition-all"
              />
            </div>
          )}
        </div>

        {/* Configuration settings (Difficulty & Question Types) */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 space-y-6">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Settings className="w-5 h-5 text-violet-500" />
              2. Interview Parameters
            </h3>

            {/* Difficulty selection */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Difficulty Level</label>
              <div className="flex gap-2">
                {difficulties.map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setDifficulty(diff)}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer ${
                      difficulty === diff
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent shadow-sm'
                        : 'border-slate-200/60 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Type selection */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Questions Category</label>
              <div className="space-y-2">
                {questionTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setQuestionType(type)}
                    className={`w-full flex items-center justify-between p-3 px-4 rounded-xl border text-xs font-bold text-left transition-all duration-200 cursor-pointer ${
                      questionType === type
                        ? 'bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 border-violet-500/40 shadow-sm'
                        : 'border-slate-200/60 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{type} Questions</span>
                    <span className={`w-2 h-2 rounded-full ${questionType === type ? 'bg-violet-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Start Button */}
            <div className="pt-2">
              <button
                onClick={handleStart}
                disabled={starting}
                className="w-full py-4 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md shadow-violet-500/10 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {starting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating Questions...
                  </>
                ) : (
                  <>
                    <Bot className="w-5 h-5" />
                    Start Mock Interview
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>
            </div>
          </div>
          
          {/* Note Card */}
          <div className="p-5 rounded-3xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/30 dark:border-amber-900/20 flex gap-3">
            <HelpCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
              <strong>Tip:</strong> Selecting 'Resume-based' or 'Project-based' questions will scan your uploaded skills tags. Make sure you upload your resume profile first to populate custom question heuristics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Roles;
