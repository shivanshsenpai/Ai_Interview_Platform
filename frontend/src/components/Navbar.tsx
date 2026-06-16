import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import { Sparkles, LayoutDashboard, LogOut } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { token, logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isDashboard = location.pathname.startsWith('/dashboard') || 
                      location.pathname.startsWith('/resume') ||
                      location.pathname.startsWith('/roles') ||
                      location.pathname.startsWith('/interview') ||
                      location.pathname.startsWith('/feedback') ||
                      location.pathname.startsWith('/history') ||
                      location.pathname.startsWith('/profile');

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-slate-200/55 dark:border-slate-800/55 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-violet-500/25 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-xl bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent tracking-tight">
              Prepair.AI
            </span>
          </Link>

          {/* Navigation Items */}
          <div className="flex items-center gap-4">
            {!isDashboard && (
              <div className="hidden md:flex items-center gap-6 mr-4">
                <a href="#features" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors">Features</a>
                <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors">How It Works</a>
                <a href="#roles" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors">Supported Roles</a>
              </div>
            )}

            {token ? (
              <div className="flex items-center gap-3">
                {isDashboard ? (
                  <div className="hidden sm:flex flex-col items-end mr-1 text-right">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Welcome</span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{user?.full_name}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-all shadow-md shadow-violet-500/10 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </button>
                )}
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold shadow-md transition-all cursor-pointer"
                >
                  Get Started
                </Link>
              </div>
            )}

            <ThemeToggle />
          </div>
        </div>
      </div>
    </nav>
  );
};
export default Navbar;
