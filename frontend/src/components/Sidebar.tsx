import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Play, 
  History, 
  User, 
  Briefcase 
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const menuItems = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Resume Profile', path: '/resume', icon: FileText },
    { name: 'Practice Role', path: '/roles', icon: Play },
    { name: 'Interview History', path: '/history', icon: History },
    { name: 'Profile Settings', path: '/profile', icon: User },
  ];

  return (
    <aside className="w-full md:w-64 border-r border-slate-200/55 dark:border-slate-800/55 bg-white dark:bg-slate-950 flex flex-col min-h-[calc(100vh-4rem)] transition-colors">
      <div className="p-6 flex-1">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400 border-l-4 border-violet-600' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900/50'
                  }`
                }
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
      
      {/* Quick Help Card */}
      <div className="p-6 border-t border-slate-100 dark:border-slate-900 hidden md:block">
        <div className="p-4 rounded-2xl bg-gradient-to-tr from-violet-50 to-indigo-50 dark:from-violet-950/10 dark:to-indigo-950/10 border border-violet-100/50 dark:border-violet-900/20 text-center">
          <Briefcase className="w-6 h-6 text-violet-600 dark:text-violet-400 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Need help preparing?</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Upload your resume first, then start a custom practice run.</p>
        </div>
      </div>
    </aside>
  );
};
export default Sidebar;
