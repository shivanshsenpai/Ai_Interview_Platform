import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { 
  Sparkles, 
  ArrowRight, 
  Upload, 
  Bot, 
  ClipboardCheck, 
  Volume2, 
  Compass, 
  ShieldCheck, 
  Loader2
} from 'lucide-react';

export const Landing: React.FC = () => {
  const { token, seedDemo } = useAuth();
  const navigate = useNavigate();
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState('');

  const handleDemoClick = async () => {
    if (token) {
      navigate('/dashboard');
      return;
    }
    
    setSeeding(true);
    setSeedError('');
    try {
      const res = await seedDemo();
      if (res.success) {
        navigate('/dashboard');
      } else {
        setSeedError(res.message);
      }
    } catch (e) {
      setSeedError('Could not connect to backend server. Make sure FastAPI is running.');
    } finally {
      setSeeding(false);
    }
  };

  const steps = [
    {
      icon: Upload,
      title: "1. Upload Resume",
      description: "Submit your PDF or DOCX resume. Our parser instantly extracts skills, projects, and work experience."
    },
    {
      icon: Compass,
      title: "2. Choose Job Role",
      description: "Select from 9+ popular domains like Frontend, Python, UPSC, HR, or type a custom role target."
    },
    {
      icon: Bot,
      title: "3. Interactive Interview",
      description: "Answer verbal or technical questions. Speak using Web Speech API or use standard text mode."
    },
    {
      icon: ClipboardCheck,
      title: "4. Detailed Feedback",
      description: "Receive scoring out of 100, grammar analysis, model answers, and links to free tutorials."
    }
  ];

  const features = [
    {
      icon: Volume2,
      title: "Voice Integration",
      description: "Real-time speech recognition (STT) and synthesized voice readings (TTS) using free browser Web Speech APIs."
    },
    {
      icon: ShieldCheck,
      title: "Free-Tier Priority",
      description: "Fully powered by SQLite local database storage and Gemini free developer APIs. No subscription or cards required."
    },
    {
      icon: Sparkles,
      title: "Dynamic Follow-ups",
      description: "The AI interviewer reads your answers and generates short context-aware follow-up questions just like a real interview."
    }
  ];

  const roles = [
    "Frontend Developer", "Java Developer", "Python Developer", "Full Stack Developer",
    "Data Analyst", "HR Interview", "UPSC Personality Interview", "Cybersecurity Analyst", "Salesforce Developer"
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      {/* Hero Section */}
      <header className="relative pt-24 pb-20 px-4 overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-violet-600/10 dark:bg-violet-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-indigo-600/10 dark:bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/30 border border-violet-200/50 dark:border-violet-800/30 text-violet-600 dark:text-violet-400 text-xs font-bold mb-6 animate-pulse-subtle">
            <Sparkles className="w-4 h-4" /> Powered by Gemini & Web Speech API
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            Master Your Next Interview with <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 dark:from-violet-400 dark:to-fuchsia-400 bg-clip-text text-transparent">
              Context-Aware AI
            </span>
          </h1>
          
          <p className="max-w-2xl mx-auto mt-6 text-base sm:text-lg text-slate-500 dark:text-slate-400 font-medium">
            Upload your resume, configure your target job role, answer questions verbally, and get detailed scoring, grammar reviews, and personalized learning materials.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate(token ? '/dashboard' : '/register')}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-lg shadow-violet-500/20 hover:shadow-violet-500/30 transition-all cursor-pointer group"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            
            <button
              onClick={handleDemoClick}
              disabled={seeding}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {seeding ? (
                <>
                  <Loader2 className="w-5 h-5 text-violet-600 animate-spin" />
                  Generating Demo Data...
                </>
              ) : (
                "Try Live Demo (No Sign-up)"
              )}
            </button>
          </div>

          {seedError && (
            <p className="text-sm font-semibold text-rose-500 dark:text-rose-400 mt-4 bg-rose-50 dark:bg-rose-950/20 py-2 px-4 rounded-xl border border-rose-200/50 dark:border-rose-900/30 inline-block">
              {seedError}
            </p>
          )}
        </div>
      </header>

      {/* Steps Section */}
      <section id="how-it-works" className="py-20 bg-slate-100/50 dark:bg-slate-900/40 border-y border-slate-200/40 dark:border-slate-900/40 transition-colors">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight">How It Works</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Practice and perfect in four simple steps</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="relative p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 shadow-sm transition-transform hover:-translate-y-1">
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/30 flex items-center justify-center text-violet-600 dark:text-violet-400 mb-5 shadow-sm">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">{step.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight">System Features</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Equipped with powerful components designed to elevate your performance</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 hover:shadow-lg hover:shadow-slate-100 dark:hover:shadow-none transition-all flex flex-col items-center text-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center mb-6 shadow-md shadow-violet-500/15">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{feat.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Roles Section */}
      <section id="roles" className="py-20 bg-slate-100/50 dark:bg-slate-900/40 border-t border-slate-200/40 dark:border-slate-900/40 transition-colors">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight mb-4">Supported Job Fields</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-12 max-w-md mx-auto font-medium">Select from standard target roles or submit a custom role title of your choice.</p>
          
          <div className="flex flex-wrap justify-center gap-3">
            {roles.map((role) => (
              <span
                key={role}
                className="px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 text-sm font-bold text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-800/50 shadow-sm transition-colors hover:border-violet-500/50"
              >
                {role}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/55 dark:border-slate-900 bg-white dark:bg-slate-950 py-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tight">Prepair.AI</span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            &copy; 2026 Prepair.AI. Built on Gemini Developer API Free tier.
          </p>
        </div>
      </footer>
    </div>
  );
};
export default Landing;
