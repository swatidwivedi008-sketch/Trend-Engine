import React from 'react';
import { LayoutDashboard, PenTool, Zap, Settings, Globe, LogOut, BookOpen, CalendarDays, Sword, Layout } from 'lucide-react';
import { AppView } from '../types';

interface SidebarProps {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  const navItems = [
    { id: AppView.DASHBOARD, label: 'Trend Radar', icon: LayoutDashboard },
    { id: AppView.STUDIO, label: 'Content Studio', icon: PenTool },
    { id: AppView.SERVICES, label: 'Service Matcher', icon: Zap },
    { id: AppView.COMPETITOR, label: 'Competitor Spy', icon: Sword },
    { id: AppView.CALENDAR, label: 'Content Calendar', icon: CalendarDays },
    { id: AppView.PAGE_BUILDER, label: 'Page Builder', icon: Layout },
    { id: AppView.SETTINGS, label: 'Integrations', icon: Settings },
  ];

  return (
    <div className="w-64 h-screen bg-slate-900 border-r border-slate-800 flex flex-col fixed left-0 top-0 no-print">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
          <Globe className="w-6 h-6 text-blue-400" />
          TrendEngine
        </h1>
        <p className="text-xs text-slate-500 mt-1">Autonomous SEO Machine</p>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onChangeView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              currentView === item.id
                ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <button
            onClick={() => onChangeView(AppView.DOCS)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              currentView === AppView.DOCS
                ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-600/20'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="font-medium">User Guide</span>
        </button>

        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-medium text-emerald-400">System Online</span>
          </div>
          <p className="text-xs text-slate-500">Gemini Pro 1.5 Connected</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;