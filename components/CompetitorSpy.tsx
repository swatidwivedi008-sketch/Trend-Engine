import React, { useState } from 'react';
import { analyzeCompetitorGap } from '../services/geminiService';
import { CompetitorGap } from '../types';
import { Sword, Search, ArrowRight, ShieldAlert, Target, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CompetitorSpy: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [gaps, setGaps] = useState<CompetitorGap[]>([]);

  const handleAnalyze = async () => {
    if (!topic) return;
    setLoading(true);
    try {
        const results = await analyzeCompetitorGap(topic);
        setGaps(results);
    } catch (e) {
        console.error(e);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="p-8 pb-24">
       <div className="flex justify-between items-end mb-8 border-b border-slate-800 pb-8">
            <div>
                <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                    <Sword className="w-8 h-8 text-red-500" /> Competitor Spy
                </h2>
                <p className="text-slate-400 mt-2 max-w-2xl">
                    Input a topic or keyword. The AI will analyze top-ranking competitors, identify their content weaknesses, and generate a battle plan to outrank them.
                </p>
            </div>
       </div>

       {/* Search Bar */}
       <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl shadow-lg mb-8">
            <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Target Keyword / Topic</label>
            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                    <input 
                        type="text" 
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                        placeholder="e.g. Best CRM for Small Business"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-12 pr-4 py-3 text-white outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all"
                    />
                </div>
                <button 
                    onClick={handleAnalyze}
                    disabled={loading || !topic}
                    className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-900/20"
                >
                    {loading ? <span className="animate-spin">⚔️</span> : <Sword className="w-5 h-5" />}
                    {loading ? 'Infiltrating...' : 'Analyze Gaps'}
                </button>
            </div>
       </div>

       {/* Results */}
       {gaps.length > 0 && (
           <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-500">
                
                {/* Visual Chart */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" /> Opportunity Leverage
                    </h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={gaps} layout="vertical" margin={{ left: 20 }}>
                                <XAxis type="number" domain={[0, 100]} hide />
                                <YAxis type="category" dataKey="competitorName" width={150} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                                    cursor={{ fill: '#334155', opacity: 0.2 }}
                                />
                                <Bar dataKey="opportunityScore" name="Opportunity Score" radius={[0, 4, 4, 0]}>
                                    {gaps.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.opportunityScore > 80 ? '#10b981' : entry.opportunityScore > 50 ? '#eab308' : '#3b82f6'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Detailed Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {gaps.map((gap, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden hover:border-red-500/50 transition-all group">
                            <div className="p-4 border-b border-slate-700 bg-slate-900/50 flex justify-between items-center">
                                <h3 className="font-bold text-white truncate max-w-[200px]">{gap.competitorName}</h3>
                                <span className={`text-xs font-bold px-2 py-1 rounded border ${gap.opportunityScore > 75 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                                    {gap.opportunityScore}% Opp
                                </span>
                            </div>
                            
                            <div className="p-5 space-y-4">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1 mb-1">
                                        <AlertTriangle className="w-3 h-3" /> Identified Weakness
                                    </span>
                                    <p className="text-sm text-slate-300 leading-relaxed">{gap.weakness}</p>
                                </div>

                                <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1 mb-1">
                                        <Target className="w-3 h-3" /> Missing Topics
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {gap.missingTopics.map((t, i) => (
                                            <span key={i} className="text-xs bg-slate-700/50 px-2 py-1 rounded text-slate-300">
                                                {t}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-red-900/10 border border-red-500/20 p-3 rounded-lg mt-2">
                                    <span className="text-[10px] font-bold text-red-400 uppercase flex items-center gap-1 mb-1">
                                        <ShieldAlert className="w-3 h-3" /> Action Plan
                                    </span>
                                    <p className="text-xs text-red-200 leading-relaxed">
                                        {gap.actionPlan}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
           </div>
       )}
    </div>
  );
};

export default CompetitorSpy;