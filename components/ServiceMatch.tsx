import React, { useEffect, useState } from 'react';
import { TrendItem, ServiceSuggestion, ServiceSearchLog, PageBuilderContext } from '../types';
import { generateServiceSuggestions } from '../services/geminiService';
import { Zap, Briefcase, PlusCircle, ArrowRight, RefreshCw, AlertCircle, Search, Hash, MapPin, Target, BarChart, Footprints, History, Clock, Trash2, ChevronRight, X, Download, FileSpreadsheet, FileText, Printer, CalendarPlus, Layout } from 'lucide-react';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface ServiceMatchProps {
  trends: TrendItem[];
  onGenerate: (topic: string) => void;
  onAddToCalendar: (service: string, desc: string) => void;
  onBuildPage?: (context: PageBuilderContext) => void;
}

const REGIONS = [
  "Global", 
  "United States", 
  "China", 
  "India", 
  "United Kingdom", 
  "Germany", 
  "Japan", 
  "France", 
  "Brazil", 
  "Canada", 
  "Australia"
];

const ServiceMatch: React.FC<ServiceMatchProps> = ({ trends, onGenerate, onAddToCalendar, onBuildPage }) => {
  const [suggestions, setSuggestions] = useState<ServiceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [niche, setNiche] = useState('');
  const [region, setRegion] = useState('Global');
  const [hasSearched, setHasSearched] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  
  // History State
  const [history, setHistory] = useState<ServiceSearchLog[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load History on Mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('te_service_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save History Helper
  const saveToHistory = (newLog: ServiceSearchLog) => {
    const updatedHistory = [newLog, ...history].slice(0, 50); // Limit to 50 items
    setHistory(updatedHistory);
    localStorage.setItem('te_service_history', JSON.stringify(updatedHistory));
  };

  const deleteLog = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem('te_service_history', JSON.stringify(updated));
  };

  const clearHistory = () => {
    if (confirm("Clear all search history?")) {
      setHistory([]);
      localStorage.removeItem('te_service_history');
    }
  };

  const restoreLog = (log: ServiceSearchLog) => {
    setNiche(log.niche);
    setRegion(log.region);
    setSuggestions(log.results);
    setHasSearched(true);
    setShowHistory(false);
  };

  // Function to fetch suggestions based on trends, niche and region
  const fetchSuggestions = (targetNiche: string, targetRegion: string) => {
    setLoading(true);
    setHasSearched(true);
    setSuggestions([]); // Clear previous to show loading state cleanly
    
    generateServiceSuggestions(trends, targetNiche, targetRegion)
        .then(data => {
            setSuggestions(data);
            // Log successful results
            if (data.length > 0) {
              const logEntry: ServiceSearchLog = {
                id: Date.now().toString(),
                timestamp: Date.now(),
                niche: targetNiche,
                region: targetRegion,
                results: data
              };
              saveToHistory(logEntry);
            }
        })
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
  };

  // Auto-fetch on mount if we have trends but no suggestions yet
  useEffect(() => {
    if (trends.length > 0 && suggestions.length === 0 && !hasSearched) {
      fetchSuggestions("General Business", "Global");
    }
  }, [trends]);

  const handleGenerate = () => {
    fetchSuggestions(niche || "General Business", region);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
        handleGenerate();
    }
  };

  const handleExport = (format: 'csv' | 'word' | 'pdf') => {
      setShowExportMenu(false);
      if (suggestions.length === 0) return;

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `TrendEngine_Report_${niche.replace(/\s+/g, '_')}_${timestamp}`;

      if (format === 'pdf') {
          try {
            // Using Landscape to fit more columns
            const doc = new jsPDF({ orientation: "landscape" });
            
            // Header
            doc.setFillColor(15, 23, 42); // Slate 900
            doc.rect(0, 0, 297, 25, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("Strategic Market Opportunity Report", 14, 16);
            
            // Meta Info
            doc.setTextColor(100, 100, 100);
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            doc.text(`Niche: ${niche}`, 14, 35);
            doc.text(`Region: ${region}`, 14, 40);
            doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 45);

            // Table Data
            const rows = suggestions.map(s => [
                s.serviceName,
                s.linkedTrend,
                `${s.relevanceScore}%\n${s.difficulty} Diff\n${s.revenuePotential} Rev`, // Combined Metrics
                s.targetAudience,
                s.firstStep,
                (s.keywords || []).join(", ")
            ]);

            autoTable(doc, {
                startY: 50,
                head: [['Service Name', 'Related Trend', 'Metrics', 'Target Persona', 'Execution Step 1', 'SEO Keywords']],
                body: rows,
                headStyles: { 
                    fillColor: [37, 99, 235], // Blue 600
                    textColor: 255,
                    fontStyle: 'bold'
                },
                alternateRowStyles: { 
                    fillColor: [241, 245, 249] // Slate 100
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 3,
                    overflow: 'linebreak',
                    valign: 'top'
                },
                columnStyles: {
                    0: { cellWidth: 40, fontStyle: 'bold' },
                    1: { cellWidth: 35 },
                    2: { cellWidth: 25, halign: 'center' },
                    3: { cellWidth: 45 },
                    4: { cellWidth: 55 },
                    5: { cellWidth: 'auto' }
                }
            });

            // Footer
            const pageCount = doc.getNumberOfPages();
            doc.setFontSize(8);
            doc.setTextColor(150);
            for(let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.text('Generated by TrendEngine.ai', 14, doc.internal.pageSize.height - 10);
            }

            doc.save(`${filename}.pdf`);
          } catch (e) {
            console.error("PDF Generation Error:", e);
            alert("Error generating PDF. Please try again.");
          }
          return;
      }

      if (format === 'csv') {
          const headers = ["Service Name", "Trend", "Match Score", "Difficulty", "Revenue Potential", "Target Persona", "First Step", "SEO Keywords", "Description"];
          const rows = suggestions.map(s => [
              s.serviceName,
              s.linkedTrend,
              s.relevanceScore + '%',
              s.difficulty,
              s.revenuePotential,
              s.targetAudience,
              s.firstStep,
              (s.keywords || []).join("; "),
              s.description
          ]);
          
          const csvContent = [
              headers.join(','),
              ...rows.map(row => row.map(cell => `"${(cell || '').toString().replace(/"/g, '""')}"`).join(','))
          ].join('\n');

          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = `${filename}.csv`;
          link.click();
      }

      if (format === 'word') {
          const content = `
              <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
              <head><meta charset='utf-8'><title>Market Analysis</title>
              <style>
                  body { font-family: 'Arial', sans-serif; line-height: 1.5; background: white; color: black; }
                  h1 { color: #2563eb; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                  .meta { color: #666; font-size: 14px; margin-bottom: 30px; }
                  .card { border: 1px solid #ddd; padding: 20px; margin-bottom: 20px; border-radius: 8px; background: #f8fafc; }
                  .card h2 { margin-top: 0; margin-bottom: 5px; font-size: 18px; color: #1e293b; }
                  .trend { color: #059669; font-size: 12px; font-family: monospace; margin-bottom: 15px; display: block; }
                  .badge { display: inline-block; padding: 4px 8px; background: #e2e8f0; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 10px; margin-right: 10px; font-weight: bold; text-transform: uppercase; }
                  .section { margin-top: 15px; padding: 15px; background: white; border: 1px solid #eee; border-radius: 4px; }
                  .label { font-weight: bold; color: #64748b; font-size: 10px; text-transform: uppercase; margin-bottom: 4px; }
                  .desc { color: #334155; font-size: 14px; margin-bottom: 10px; }
                  .keywords { color: #475569; font-size: 13px; font-style: italic; }
              </style>
              </head>
              <body>
                  <h1>Strategic Market Opportunity Report</h1>
                  <div class="meta">
                    <strong>Niche:</strong> ${niche} &nbsp;|&nbsp; 
                    <strong>Region:</strong> ${region} &nbsp;|&nbsp; 
                    <strong>Date:</strong> ${timestamp}
                  </div>
                  ${suggestions.map(s => `
                      <div class="card">
                          <h2>${s.serviceName}</h2>
                          <span class="trend">Linked Trend: ${s.linkedTrend} (${s.relevanceScore}% Match)</span>
                          <p class="desc">${s.description}</p>
                          <div style="margin-bottom: 10px;">
                              <span class="badge">Difficulty: ${s.difficulty}</span>
                              <span class="badge">Revenue: ${s.revenuePotential}</span>
                          </div>
                          <div class="section">
                              <div class="label">Target Persona</div>
                              <div style="margin-bottom: 10px; font-size: 13px;">${s.targetAudience}</div>
                              
                              <div class="label">Execution Step 1</div>
                              <div style="margin-bottom: 10px; font-size: 13px;">${s.firstStep}</div>
                              
                              <div class="label">SEO Keywords</div>
                              <div class="keywords">${(s.keywords || []).join(", ")}</div>
                          </div>
                      </div>
                  `).join('')}
              </body></html>
          `;
          
          const blob = new Blob([content], { type: 'application/msword' });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = `${filename}.doc`;
          link.click();
      }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff?.toLowerCase()) {
      case 'low': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'high': return 'bg-red-500/10 text-red-400 border-red-500/20';
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  const getRevenueColor = (rev: string) => {
    switch (rev?.toLowerCase()) {
      case 'high': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'medium': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'low': return 'bg-slate-500/10 text-slate-400';
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  return (
    <div className="p-8 pb-24 relative min-h-screen service-match-container">
      {/* Print Header */}
      <div className="print-header hidden">
        <h1 className="text-3xl font-bold mb-2">TrendEngine Strategic Report</h1>
        <p>Market Analysis for {niche || 'General Business'} in {region}</p>
      </div>

      <div className="flex justify-between items-start mb-8 no-print">
        <div>
          <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            <Zap className="w-8 h-8 text-yellow-400" />
            Strategic Service Matcher
          </h2>
          <p className="text-slate-400 mt-2 max-w-2xl">
            Advanced analysis combining real-time trends with business modeling to suggest high-viability service launches.
          </p>
        </div>
        <div className="flex gap-2">
            {/* Export Dropdown */}
            {suggestions.length > 0 && (
                <div className="relative">
                    <button 
                        onClick={() => setShowExportMenu(!showExportMenu)}
                        className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-all flex items-center gap-2 text-sm font-medium"
                    >
                        <Download className="w-4 h-4" /> Export
                    </button>
                    {showExportMenu && (
                        <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
                            <button onClick={() => handleExport('pdf')} className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                <Printer className="w-4 h-4 text-slate-400" /> Download PDF
                            </button>
                            <button onClick={() => handleExport('csv')} className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2 border-t border-slate-700/50">
                                <FileSpreadsheet className="w-4 h-4 text-green-400" /> Download CSV
                            </button>
                            <button onClick={() => handleExport('word')} className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2 border-t border-slate-700/50">
                                <FileText className="w-4 h-4 text-blue-400" /> Download Word
                            </button>
                        </div>
                    )}
                </div>
            )}
            
            <button 
            onClick={() => setShowHistory(!showHistory)}
            className={`px-4 py-2 rounded-lg border transition-all flex items-center gap-2 text-sm font-medium ${showHistory ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
            >
            <History className="w-4 h-4" />
            {showHistory ? 'Hide Logs' : 'View Logs'}
            </button>
        </div>
      </div>

      <div className="flex gap-6 relative">
        {/* Main Content Area */}
        <div className={`transition-all duration-300 ${showHistory ? 'w-2/3' : 'w-full'}`}>
          {/* Input Control */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl mb-8 shadow-lg shadow-black/20 input-section no-print">
            <div className="flex flex-col md:flex-row gap-4 items-end">
                
                {/* Niche Input */}
                <div className="flex-1 w-full">
                    <label className="block text-sm font-medium text-slate-400 mb-2">Target Industry / Niche</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Briefcase className="w-4 h-4 text-slate-500" />
                        </div>
                        <input 
                            type="text" 
                            value={niche}
                            onChange={(e) => setNiche(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="e.g. Real Estate, SaaS, Fitness Coaching..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-600 transition-all"
                        />
                    </div>
                </div>

                {/* Region Select */}
                <div className="w-full md:w-64">
                    <label className="block text-sm font-medium text-slate-400 mb-2">Target Region</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <MapPin className="w-4 h-4 text-slate-500" />
                        </div>
                        <select
                            value={region}
                            onChange={(e) => setRegion(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                        >
                            {REGIONS.map(r => (
                                <option key={r} value={r}>{r}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <button 
                    onClick={handleGenerate}
                    disabled={loading}
                    className="w-full md:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none min-w-[160px]"
                >
                    {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    {loading ? 'Analyzing...' : 'Analyze Market'}
                </button>
            </div>
            <div className="flex justify-between items-center mt-2">
                <p className="text-xs text-slate-500">
                    AI will prioritize {region === 'Global' ? 'global' : region} trends for your niche.
                </p>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center h-48 no-print">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                <p className="text-sm text-slate-500 animate-pulse">
                    {trends.length === 0 ? `Scouring ${region} for ${niche} trends...` : `Building business models for ${niche} in ${region}...`}
                </p>
              </div>
            </div>
          )}

          {/* State: Initial Empty State */}
          {!loading && !hasSearched && suggestions.length === 0 && (
            <div className="bg-slate-800/50 rounded-xl p-12 text-center text-slate-500 border border-slate-700 border-dashed no-print">
                <RefreshCw className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-white mb-2">Market Analysis Ready</h3>
                <p className="mb-4">Select your region and niche above to generate high-value opportunities.</p>
            </div>
          )}

          {/* State: No Results */}
          {!loading && hasSearched && suggestions.length === 0 && (
            <div className="bg-slate-800/50 rounded-xl p-8 text-center border border-slate-700 border-dashed no-print">
                <AlertCircle className="w-10 h-10 mx-auto mb-3 text-slate-600" />
                <h3 className="text-lg font-medium text-white mb-1">No Viable Models Found</h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                    We couldn't identify high-confidence service models for <strong>"{niche}"</strong> in <strong>{region}</strong>. 
                    <br/><br/>
                    Try a broader niche or switch to 'Global'.
                </p>
            </div>
          )}

          {/* Results Grid */}
          <div className={`grid grid-cols-1 ${showHistory ? 'lg:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-6`}>
            {suggestions.map((suggestion, idx) => (
              <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl hover:border-blue-500/50 transition-all group relative overflow-hidden flex flex-col h-full animate-in fade-in zoom-in duration-300 shadow-xl shadow-black/20 service-card" style={{animationDelay: `${idx * 100}ms`}}>
                
                {/* Header / Score */}
                <div className="p-6 pb-4 border-b border-slate-700/50 relative bg-slate-800/50">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                            {suggestion.relevanceScore}% Match
                        </span>
                        {/* Business Badges */}
                        <div className="flex gap-2">
                            {suggestion.difficulty && (
                              <span className={`text-[10px] font-bold px-2 py-1 rounded border ${getDifficultyColor(suggestion.difficulty)}`}>
                                  {suggestion.difficulty} Effort
                              </span>
                            )}
                            {suggestion.revenuePotential && (
                              <span className={`text-[10px] font-bold px-2 py-1 rounded border ${getRevenueColor(suggestion.revenuePotential)}`}>
                                  {suggestion.revenuePotential} Rev
                              </span>
                            )}
                        </div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-1 pr-4 leading-tight">{suggestion.serviceName}</h3>
                    <p className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
                        <ArrowRight className="w-3 h-3" /> Trend: {suggestion.linkedTrend}
                    </p>
                </div>

                {/* Body */}
                <div className="p-6 flex-1 flex flex-col gap-6">
                    <p className="text-slate-400 text-sm leading-relaxed">
                        {suggestion.description}
                    </p>

                    {/* Strategy Blueprint Section */}
                    <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700/50 space-y-3">
                        <div className="flex items-start gap-2">
                            <Target className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                            <div>
                                <span className="text-xs font-bold text-slate-300 uppercase block mb-0.5">Target Persona</span>
                                <p className="text-xs text-slate-400">{suggestion.targetAudience || 'General Market'}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <Footprints className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                            <div>
                                <span className="text-xs font-bold text-slate-300 uppercase block mb-0.5">Execution Step 1</span>
                                <p className="text-xs text-slate-400">{suggestion.firstStep || 'Create Landing Page'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Keywords Section */}
                    {suggestion.keywords && suggestion.keywords.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          <Hash className="w-3 h-3" /> SEO Keywords
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {suggestion.keywords.slice(0, 4).map((kw, kIdx) => (
                            <span key={kIdx} className="px-2 py-1 rounded bg-slate-700/50 text-slate-300 text-[10px] border border-slate-600/50 hover:border-blue-500/30 transition-colors cursor-default">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
                
                {/* Footer Action */}
                <div className="p-4 bg-slate-900/30 border-t border-slate-700/50 grid grid-cols-6 gap-2">
                    <button 
                      onClick={() => onGenerate(`Service Landing Page: ${suggestion.serviceName} - Capitalizing on trend: ${suggestion.linkedTrend} (Target: ${suggestion.targetAudience})`)}
                      className="col-span-4 py-2.5 bg-slate-700 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2 text-sm font-bold shadow-lg shadow-black/20"
                    >
                        <PlusCircle className="w-4 h-4" />
                        Draft Content
                    </button>
                    <button 
                        onClick={() => onBuildPage && onBuildPage({
                            serviceName: suggestion.serviceName,
                            description: suggestion.description,
                            targetAudience: suggestion.targetAudience,
                            uniqueSellingPoint: suggestion.firstStep
                        })}
                        className="col-span-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center justify-center transition-colors border border-indigo-500"
                        title="Build Landing Page"
                    >
                        <Layout className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={() => onAddToCalendar(suggestion.serviceName, suggestion.description)}
                        className="col-span-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg flex items-center justify-center transition-colors border border-slate-700"
                        title="Add to Calendar"
                    >
                        <CalendarPlus className="w-5 h-5" />
                    </button>
                </div>
              </div>
            ))}
          </div>

           {/* Upsell / Helper */}
           {!loading && suggestions.length > 0 && (
                <div className="mt-8 bg-gradient-to-br from-blue-900/20 to-indigo-900/20 border border-blue-500/30 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center no-print">
                    <div className="p-4 rounded-full bg-blue-600/20 mb-4">
                        <BarChart className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">Pivot Strategy</h3>
                    <p className="text-slate-400 text-sm mb-4">Try a different industry niche to see how you can pivot existing trends.</p>
                    <button 
                        onClick={() => { setNiche(''); document.querySelector('input')?.focus(); }}
                        className="text-blue-400 text-sm font-medium hover:text-blue-300"
                    >
                        Reset Filter &rarr;
                    </button>
                </div>
            )}
        </div>

        {/* History Sidebar */}
        {showHistory && (
           <div className="w-1/3 min-w-[320px] bg-slate-800 border-l border-slate-700 fixed right-0 top-0 bottom-0 shadow-2xl z-50 overflow-hidden flex flex-col animate-in slide-in-from-right duration-300 no-print">
             <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-900">
               <h3 className="font-bold text-white flex items-center gap-2">
                 <History className="w-5 h-5 text-blue-400" />
                 Analysis Logs
               </h3>
               <button onClick={() => setShowHistory(false)} className="text-slate-400 hover:text-white">
                 <X className="w-5 h-5" />
               </button>
             </div>
             
             <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-900/50">
               {history.length === 0 ? (
                 <div className="text-center py-10 text-slate-500">
                   <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
                   <p className="text-sm">No search history found.</p>
                 </div>
               ) : (
                 <div className="space-y-3">
                   {history.map((log) => (
                     <div key={log.id} onClick={() => restoreLog(log)} className="bg-slate-800 border border-slate-700 p-4 rounded-lg hover:border-blue-500/50 cursor-pointer group transition-all">
                       <div className="flex justify-between items-start mb-2">
                         <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">
                           {new Date(log.timestamp).toLocaleDateString()}
                         </span>
                         <button 
                            onClick={(e) => deleteLog(log.id, e)} 
                            className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                         >
                            <Trash2 className="w-3.5 h-3.5" />
                         </button>
                       </div>
                       <h4 className="text-white font-medium mb-1 truncate">{log.niche}</h4>
                       <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                          <MapPin className="w-3 h-3" /> {log.region}
                       </div>
                       <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-700/50">
                          <span className="text-blue-400">{log.results.length} Suggestions</span>
                          <span className="text-slate-500 flex items-center gap-1 group-hover:text-white transition-colors">
                             Restore <ChevronRight className="w-3 h-3" />
                          </span>
                       </div>
                     </div>
                   ))}
                 </div>
               )}
             </div>

             {history.length > 0 && (
                <div className="p-4 border-t border-slate-700 bg-slate-900">
                  <button onClick={clearHistory} className="w-full py-2 text-xs text-slate-500 hover:text-red-400 border border-slate-700 hover:border-red-400/30 rounded flex items-center justify-center gap-2 transition-colors">
                    <Trash2 className="w-3 h-3" /> Clear History
                  </button>
                </div>
             )}
           </div>
        )}
      </div>
    </div>
  );
};

export default ServiceMatch;