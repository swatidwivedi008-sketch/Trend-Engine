import React, { useMemo, useState } from 'react';
import { TrendItem } from '../types';
import { 
  ArrowUpRight, Search, Activity, FileText, Zap, 
  Cpu, Briefcase, Film, FlaskConical, Trophy, Globe, Flame, MapPin, Target, Radar, Info, CalendarPlus
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  trends: TrendItem[];
  source: string;
  isScanning: boolean;
  onScan: (niche: string, region: string) => void;
  onGenerate: (topic: string) => void;
  onAddToCalendar: (topic: string, category: string) => void;
}

const REGIONS = [
  "Global", "United States", "China", "India", "United Kingdom", 
  "Germany", "Japan", "France", "Brazil", "Canada", "Australia"
];

const CategoryIcon: React.FC<{ category: string }> = ({ category }) => {
  const c = category.toLowerCase();
  if (c.includes('tech')) return <Cpu className="w-4 h-4 text-blue-400" />;
  if (c.includes('business') || c.includes('finance')) return <Briefcase className="w-4 h-4 text-emerald-400" />;
  if (c.includes('entertain')) return <Film className="w-4 h-4 text-purple-400" />;
  if (c.includes('health') || c.includes('science')) return <FlaskConical className="w-4 h-4 text-teal-400" />;
  if (c.includes('sport')) return <Trophy className="w-4 h-4 text-orange-400" />;
  return <Globe className="w-4 h-4 text-slate-400" />;
};

const Dashboard: React.FC<DashboardProps> = ({ trends, source, isScanning, onScan, onGenerate, onAddToCalendar }) => {
  const [scanNiche, setScanNiche] = useState('General');
  const [scanRegion, setScanRegion] = useState('Global');

  // Sort by volume descending
  const sortedTrends = useMemo(() => {
    return [...trends].sort((a, b) => b.volume - a.volume);
  }, [trends]);

  // Top 3 for "Breaking News"
  const breakingTrends = sortedTrends.slice(0, 3);
  
  // Group rest by category
  const categorizedTrends = useMemo(() => {
    const groups: Record<string, TrendItem[]> = {};
    sortedTrends.forEach(trend => {
      const cat = trend.category || 'General';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(trend);
    });
    return groups;
  }, [sortedTrends]);

  const categories = Object.keys(categorizedTrends);

  return (
    <div className="p-8 space-y-8 pb-24">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-800 pb-8">
        <div>
          <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            Trend Radar <Activity className="w-6 h-6 text-red-500 animate-pulse" />
          </h2>
          <p className="text-slate-400 mt-2 max-w-xl leading-relaxed">
            Live market intelligence. Configure the scanner below to intercept high-traffic topics relevant to your specific business niche and region.
          </p>
        </div>
        {trends.length > 0 && (
            <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700 flex items-center gap-2">
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Source Engine</span>
                <span className={`text-xs font-mono font-medium ${source.includes('Offline') ? 'text-red-400' : 'text-blue-400'}`}>
                    {source}
                </span>
            </div>
        )}
      </div>

      {/* Mission Control Panel */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-xl shadow-black/20">
         <div className="flex items-center gap-2 mb-4 text-blue-400 text-sm font-bold uppercase tracking-wider">
            <Radar className="w-4 h-4" /> Intelligence Parameters
         </div>
         <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Target Niche</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Target className="w-4 h-4 text-slate-500" />
                    </div>
                    <input 
                        type="text" 
                        value={scanNiche}
                        onChange={(e) => setScanNiche(e.target.value)}
                        placeholder="e.g. SaaS, Biohacking, Crypto..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>
            </div>
            
            <div className="w-full md:w-64">
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Region Source</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MapPin className="w-4 h-4 text-slate-500" />
                    </div>
                    <select
                        value={scanRegion}
                        onChange={(e) => setScanRegion(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                    >
                        {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                </div>
            </div>

            <button
              onClick={() => onScan(scanNiche, scanRegion)}
              disabled={isScanning}
              className={`px-8 py-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all shadow-lg min-w-[200px] ${
                isScanning
                  ? 'bg-slate-700 text-slate-400 cursor-wait'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20 hover:scale-[1.02]'
              }`}
            >
              {isScanning ? (
                <>
                  <Activity className="w-5 h-5 animate-spin" /> Scanning...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" /> Initialize Scan
                </>
              )}
            </button>
         </div>
      </div>

      {trends.length === 0 && !isScanning && (
         <div className="bg-slate-800/30 border border-slate-700 border-dashed rounded-xl p-16 text-center animate-in fade-in duration-700">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-slate-800/50">
                <Globe className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-medium text-white">Radar Standby</h3>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
                Set your parameters above and initialize a scan to detect real-time viral anomalies.
            </p>
         </div>
      )}

      {/* Breaking News Section */}
      {breakingTrends.length > 0 && (
        <section className="animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-2 mb-4">
            <Flame className="w-5 h-5 text-orange-500" />
            <h3 className="text-lg font-bold text-white uppercase tracking-wider">Top Detected Signals</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {breakingTrends.map((trend, idx) => (
              <div key={idx} className="bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700 rounded-xl p-6 relative overflow-hidden group hover:border-blue-500/50 transition-all shadow-lg flex flex-col">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl -mr-8 -mt-8 group-hover:bg-blue-500/20 transition-all"></div>
                
                <div className="relative z-10 flex-1">
                    <div className="flex justify-between items-start mb-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-700/50 text-[10px] font-medium text-slate-300 border border-slate-600">
                           <CategoryIcon category={trend.category} />
                           {trend.category}
                        </span>
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                            <Activity className="w-3 h-3" /> {trend.volume}/100 Vol
                        </span>
                    </div>
                    
                    <h4 className="text-xl font-bold text-white mb-2 leading-tight group-hover:text-blue-400 transition-colors">
                        {trend.topic}
                    </h4>
                    
                    <p className="text-sm text-slate-400 mb-6 line-clamp-3 leading-relaxed">
                        {trend.reason}
                    </p>
                </div>
                
                <div className="relative z-10 grid grid-cols-5 gap-2 mt-auto">
                    <button 
                        onClick={() => onGenerate(trend.topic)}
                        className="col-span-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-900/20"
                    >
                        Architect Content <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => onAddToCalendar(trend.topic, trend.category)}
                        className="col-span-1 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-lg flex items-center justify-center transition-colors"
                        title="Add to Calendar"
                    >
                        <CalendarPlus className="w-5 h-5" />
                    </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Categories Grid */}
      {categories.length > 0 && (
        <section className="animate-in slide-in-from-bottom-8 duration-700 delay-100">
           <h3 className="text-lg font-bold text-white uppercase tracking-wider mb-6 flex items-center gap-2">
             <Globe className="w-5 h-5 text-blue-400" /> Category Feeds
           </h3>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {categories.map((cat) => (
                 <div key={cat} className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden flex flex-col hover:border-slate-600 transition-colors">
                    <div className="p-4 border-b border-slate-700/50 bg-slate-800 flex items-center gap-2">
                       <CategoryIcon category={cat} />
                       <h4 className="font-bold text-slate-200">{cat}</h4>
                    </div>
                    <div className="divide-y divide-slate-700/50 flex-1">
                       {categorizedTrends[cat].map((trend, idx) => (
                          <div key={idx} className="p-4 hover:bg-slate-700/30 transition-colors group">
                             <div className="flex justify-between items-start gap-3">
                                <h5 className="text-sm font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                                    {trend.topic}
                                </h5>
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={() => onAddToCalendar(trend.topic, trend.category)}
                                        className="text-slate-500 hover:text-emerald-400 transition-colors p-1.5 hover:bg-slate-700 rounded"
                                        title="Add to Calendar"
                                    >
                                        <CalendarPlus className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                    onClick={() => onGenerate(trend.topic)}
                                    className="text-slate-500 hover:text-blue-400 transition-colors p-1.5 hover:bg-slate-700 rounded"
                                    title="Create Content"
                                    >
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                             </div>
                             <div className="mt-2 flex items-center justify-between">
                                <span className="text-xs text-slate-500 line-clamp-1 flex-1 mr-2">{trend.reason}</span>
                                {/* Mini Volume Bar */}
                                <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden flex-shrink-0" title={`Traffic Volume: ${trend.volume}`}>
                                    <div 
                                        className={`h-full rounded-full ${trend.volume > 80 ? 'bg-emerald-500' : trend.volume > 50 ? 'bg-yellow-500' : 'bg-blue-500'}`} 
                                        style={{ width: `${trend.volume}%` }}
                                    ></div>
                                </div>
                             </div>
                          </div>
                       ))}
                    </div>
                 </div>
              ))}
           </div>
        </section>
      )}

      {/* Analytics Footer */}
      {trends.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mt-8">
             <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Traffic Volume Distribution</h3>
             <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sortedTrends.slice(0, 10)}>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                      cursor={{ fill: '#334155', opacity: 0.2 }}
                    />
                    <Bar dataKey="volume" radius={[4, 4, 0, 0]}>
                      {sortedTrends.slice(0, 10).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index < 3 ? '#ef4444' : '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
      )}
    </div>
  );
};

export default Dashboard;