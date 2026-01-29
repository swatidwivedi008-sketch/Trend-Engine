import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ContentStudio from './components/ContentStudio';
import ServiceMatch from './components/ServiceMatch';
import Settings from './components/Settings';
import Documentation from './components/Documentation';
import CompetitorSpy from './components/CompetitorSpy';
import ContentCalendar from './components/ContentCalendar';
import PageBuilder from './components/PageBuilder';
import { AppView, TrendItem, CalendarTask, PageBuilderContext } from './types';
import { fetchRealTimeTrends } from './services/geminiService';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [trendSource, setTrendSource] = useState<string>('Unknown');
  const [isScanning, setIsScanning] = useState(false);
  const [activeDraftTopic, setActiveDraftTopic] = useState<string>('');
  const [pageBuilderContext, setPageBuilderContext] = useState<PageBuilderContext | undefined>(undefined);

  const handleScanTrends = async (niche: string = "General", region: string = "Global") => {
    setIsScanning(true);
    try {
      const { trends: newTrends, source } = await fetchRealTimeTrends(niche, region);
      setTrends(newTrends);
      setTrendSource(source);
    } catch (error) {
      console.error("Scan failed", error);
    } finally {
      setIsScanning(false);
    }
  };

  const handleGenerateDraft = (topic: string) => {
    setActiveDraftTopic(topic);
    setCurrentView(AppView.STUDIO);
  };

  const handleBuildPage = (context: PageBuilderContext) => {
      setPageBuilderContext(context);
      setCurrentView(AppView.PAGE_BUILDER);
  };

  const handleAddToCalendar = (title: string, tag: string, description: string) => {
    const newTask: CalendarTask = {
      id: Date.now().toString(),
      title: title,
      status: 'idea',
      priority: 'medium',
      tag: tag,
      description: description,
      dueDate: new Date(Date.now() + 604800000).toISOString().split('T')[0] // Default +1 week
    };

    const saved = localStorage.getItem('te_calendar_tasks');
    const tasks = saved ? JSON.parse(saved) : [];
    localStorage.setItem('te_calendar_tasks', JSON.stringify([...tasks, newTask]));

    // Simple visual feedback
    const feedback = document.createElement('div');
    feedback.className = "fixed bottom-6 right-6 bg-indigo-600 text-white px-6 py-3 rounded-lg shadow-2xl z-50 flex items-center gap-2 font-bold animate-in slide-in-from-bottom-10 fade-in";
    feedback.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="m9 16 2 2 4-4"/></svg> Added to Calendar`;
    document.body.appendChild(feedback);
    setTimeout(() => document.body.removeChild(feedback), 2500);
  };

  const renderContent = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return (
          <Dashboard 
            trends={trends} 
            source={trendSource}
            isScanning={isScanning} 
            onScan={handleScanTrends} 
            onGenerate={handleGenerateDraft}
            onAddToCalendar={(topic, category) => handleAddToCalendar(topic, category, `Trend source: ${trendSource}`)}
          />
        );
      case AppView.STUDIO:
        return <ContentStudio initialTopic={activeDraftTopic} />;
      case AppView.SERVICES:
        return <ServiceMatch 
          trends={trends} 
          onGenerate={handleGenerateDraft} 
          onAddToCalendar={(service, desc) => handleAddToCalendar(service, 'Service', desc)}
          onBuildPage={handleBuildPage}
        />;
      case AppView.COMPETITOR:
        return <CompetitorSpy />;
      case AppView.CALENDAR:
        return <ContentCalendar onEdit={handleGenerateDraft} />;
      case AppView.PAGE_BUILDER:
        return <PageBuilder initialContext={pageBuilderContext} />;
      case AppView.SETTINGS:
        return <Settings />;
      case AppView.DOCS:
        return <Documentation />;
      default:
        return <Dashboard 
          trends={trends} 
          source={trendSource}
          isScanning={isScanning} 
          onScan={handleScanTrends}
          onGenerate={handleGenerateDraft}
          onAddToCalendar={(topic, category) => handleAddToCalendar(topic, category, `Trend source: ${trendSource}`)}
        />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-900 text-slate-100">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      <main className="flex-1 ml-64 bg-slate-900">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;