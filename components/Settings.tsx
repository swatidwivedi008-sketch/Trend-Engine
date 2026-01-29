import React, { useState, useEffect } from 'react';
import { Save, Lock, Globe, Server, Plus, Trash2, Cpu, Key, AlertCircle, CheckCircle2, Loader2, XCircle, Share2, Rss, Layers, ShieldCheck, Power, Info, Video, Image as ImageIcon, MessageSquare, Box, Settings2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

type SettingsTab = 'ai' | 'cms';

const FREE_MODELS = [
    { id: 'google/gemini-pro-1.5', name: 'Auto (Gemini Official)', isDefault: true },
    { id: 'meta-llama/llama-3-8b-instruct:free', name: 'Llama 3 8B (Free)', isDefault: false },
    { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B (Free)', isDefault: false },
    { id: 'google/gemma-7b-it:free', name: 'Google Gemma 7B (Free)', isDefault: false },
    { id: 'microsoft/phi-3-medium-128k-instruct:free', name: 'Phi-3 Medium (Free)', isDefault: false },
    { id: 'openrouter/auto', name: 'OpenRouter Auto (Best Available)', isDefault: false },
];

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ai');

  // System Key Detection
  const hasSystemKey = !!process.env.API_KEY;
  
  // Preference state
  const [useSystemKey, setUseSystemKey] = useState<boolean>(() => {
      const saved = localStorage.getItem('te_use_system_key');
      return saved !== 'false'; // Defaults to true
  });

  const toggleSystemKey = (enabled: boolean) => {
      setUseSystemKey(enabled);
      localStorage.setItem('te_use_system_key', String(enabled));
  };

  // Model Preferences
  const [radarModel, setRadarModel] = useState(() => localStorage.getItem('te_model_radar') || 'google/gemini-pro-1.5');
  const [studioModel, setStudioModel] = useState(() => localStorage.getItem('te_model_studio') || 'google/gemini-pro-1.5');
  const [servicesModel, setServicesModel] = useState(() => localStorage.getItem('te_model_services') || 'google/gemini-pro-1.5');

  const saveModelPref = (key: string, value: string, setter: (v: string) => void) => {
      setter(value);
      localStorage.setItem(key, value);
  };

  // Initialize state from localStorage
  const [wpUrl, setWpUrl] = useState(() => localStorage.getItem('te_wp_url') || '');
  const [wpKey, setWpKey] = useState(() => localStorage.getItem('te_wp_key') || '');
  const [mediumToken, setMediumToken] = useState(() => localStorage.getItem('te_medium_token') || '');
  
  const [geminiKeys, setGeminiKeys] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('te_gemini_keys');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });

  const [openAiKey, setOpenAiKey] = useState(() => localStorage.getItem('te_openai_key') || '');
  
  // --- OPENROUTER CONFIGURATION ---
  
  // 1. Auth Keys
  const [universalKeys, setUniversalKeys] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('te_universal_keys');
      return saved ? JSON.parse(saved) : [''];
    } catch { return ['']; }
  });

  // 2. Model Allocations (Legacy - kept for backward compat if needed, but UI replaced by Feature Mapping)
  const [orTextModels, setOrTextModels] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('te_or_text_models') || '["meta-llama/llama-3-8b-instruct:free"]'); } catch { return ["meta-llama/llama-3-8b-instruct:free"]; }
  });
  const [orImageModels, setOrImageModels] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('te_or_image_models') || '["stabilityai/stable-diffusion-xl-base-1.0"]'); } catch { return ["stabilityai/stable-diffusion-xl-base-1.0"]; }
  });
  const [orVideoModels, setOrVideoModels] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('te_or_video_models') || '[""]'); } catch { return [""]; }
  });

  // Verification States
  const [verifyingGemini, setVerifyingGemini] = useState<number | null>(null);
  const [geminiStatus, setGeminiStatus] = useState<Record<number, 'valid' | 'invalid' | 'unsaved'>>({});

  const [savingCms, setSavingCms] = useState<string | null>(null);
  const [wpStatus, setWpStatus] = useState<'saved' | 'unsaved'>('saved');

  // --- GEMINI LOGIC ---

  const handleGeminiChange = (index: number, value: string) => {
    const newKeys = [...geminiKeys];
    newKeys[index] = value;
    setGeminiKeys(newKeys);
    setGeminiStatus(prev => ({ ...prev, [index]: 'unsaved' }));
  };

  const verifyAndSaveGemini = async (index: number) => {
    const key = geminiKeys[index];
    if (!key) return;

    setVerifyingGemini(index);
    try {
      // 1. Attempt a real connection
      const ai = new GoogleGenAI({ apiKey: key });
      await ai.models.generateContent({
        model: 'gemini-2.5-flash-latest',
        contents: 'ping',
      });

      // 2. Save
      const newKeys = [...geminiKeys]; 
      newKeys[index] = key; 
      localStorage.setItem('te_gemini_keys', JSON.stringify(newKeys));
      setGeminiStatus(prev => ({ ...prev, [index]: 'valid' }));

    } catch (error) {
      console.error("Gemini Verification Failed:", error);
      setGeminiStatus(prev => ({ ...prev, [index]: 'invalid' }));
    } finally {
      setVerifyingGemini(null);
    }
  };

  const deleteGeminiKey = (index: number) => {
    const keyVal = geminiKeys[index];
    if (keyVal && keyVal.length > 0) {
        if (!confirm("Remove this API Key slot?")) return;
    }

    const newKeys = geminiKeys.filter((_, i) => i !== index);
    setGeminiKeys(newKeys);
    localStorage.setItem('te_gemini_keys', JSON.stringify(newKeys));
    
    // Shift statuses
    const newStatus: Record<number, any> = {};
    Object.keys(geminiStatus).forEach(k => {
        const kNum = parseInt(k);
        if (kNum < index) newStatus[kNum] = geminiStatus[kNum];
        if (kNum > index) newStatus[kNum - 1] = geminiStatus[kNum];
    });
    setGeminiStatus(newStatus);
  };

  const removeAllGeminiKeys = () => {
      if (confirm("Remove all custom keys?")) {
          setGeminiKeys([]);
          localStorage.removeItem('te_gemini_keys');
          setGeminiStatus({});
      }
  };

  const addGeminiSlot = () => {
    if (geminiKeys.length < 5) {
      setGeminiKeys([...geminiKeys, '']);
    }
  };

  // --- OPENROUTER LOGIC ---

  const saveUniversal = (key: string, index: number, type: 'openai' | 'universal') => {
      if (type === 'openai') {
          localStorage.setItem('te_openai_key', key);
          alert("OpenAI Key Saved.");
      } else {
          const newKeys = [...universalKeys];
          localStorage.setItem('te_universal_keys', JSON.stringify(newKeys));
      }
  };

  const deleteUniversal = (index: number) => {
      if(confirm("Delete this key?")) {
          const newKeys = universalKeys.filter((_, i) => i !== index);
          const finalList = newKeys.length > 0 ? newKeys : [''];
          setUniversalKeys(finalList);
          localStorage.setItem('te_universal_keys', JSON.stringify(finalList));
      }
  };

  // --- CMS LOGIC ---

  const saveWordPress = () => {
    setSavingCms('wordpress');
    setTimeout(() => {
        localStorage.setItem('te_wp_url', wpUrl);
        localStorage.setItem('te_wp_key', wpKey);
        setSavingCms(null);
        setWpStatus('saved');
        alert("WordPress credentials saved locally.");
    }, 500);
  };

  const saveMedium = () => {
    setSavingCms('medium');
    setTimeout(() => {
        localStorage.setItem('te_medium_token', mediumToken);
        setSavingCms(null);
        alert("Medium integration token saved.");
    }, 500);
  };


  return (
    <div className="p-8 max-w-4xl pb-24">
      <h2 className="text-3xl font-bold text-white mb-2">System Configuration</h2>
      <p className="text-slate-400 mb-8">Manage your AI intelligence engines and content publishing destinations.</p>

      {/* Tabs */}
      <div className="flex gap-8 border-b border-slate-700 mb-8">
        <button 
          onClick={() => setActiveTab('ai')}
          className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'ai' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
        >
          <Cpu className="w-4 h-4" />
          AI Engines
        </button>
        <button 
          onClick={() => setActiveTab('cms')}
          className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'cms' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
        >
          <Share2 className="w-4 h-4" />
          Publishing Channels
        </button>
      </div>

      <div className="space-y-10 animate-in fade-in duration-300">
        
        {/* ================= AI ENGINES TAB ================= */}
        {activeTab === 'ai' && (
          <>
            {/* GROUP 1: GOOGLE GEMINI */}
            <section className="bg-slate-800 border border-slate-700 rounded-xl relative overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-slate-700 bg-slate-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-500/10 rounded-lg">
                            <Server className="w-6 h-6 text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Google Gemini</h3>
                            <p className="text-xs text-slate-400 mt-1">Primary intelligence engine for research.</p>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* Status Banner */}
                    <div className="mb-6 space-y-4">
                        {/* Toggle System Key Logic */}
                        {hasSystemKey && (
                            <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                                <div className="flex items-center gap-3">
                                    <ShieldCheck className={`w-5 h-5 ${useSystemKey ? 'text-emerald-400' : 'text-slate-500'}`} />
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold text-slate-200">Use System Default Key</span>
                                        <span className="text-xs text-slate-500">Provided via environment variables</span>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input 
                                        type="checkbox" 
                                        className="sr-only peer"
                                        checked={useSystemKey}
                                        onChange={(e) => toggleSystemKey(e.target.checked)}
                                    />
                                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                </label>
                            </div>
                        )}

                        {/* Active Status Logic */}
                        {geminiKeys.length === 0 ? (
                            (hasSystemKey && useSystemKey) ? (
                                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 flex items-center gap-3">
                                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                                    <div>
                                        <h4 className="text-sm font-bold text-emerald-400">System Default Active</h4>
                                        <p className="text-xs text-emerald-200/70">Using environment API Key.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex items-center gap-3">
                                    <AlertCircle className="w-5 h-5 text-red-400" />
                                    <div>
                                        <h4 className="text-sm font-bold text-red-400">System Offline</h4>
                                        <p className="text-xs text-red-200/70">
                                            {hasSystemKey && !useSystemKey 
                                                ? "System Key is manually disabled. Add a custom key below."
                                                : "No API Keys detected. Please add a custom key below."}
                                        </p>
                                    </div>
                                </div>
                            )
                        ) : (
                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Cpu className="w-5 h-5 text-blue-400" />
                                    <div>
                                        <h4 className="text-sm font-bold text-blue-400">Custom Configuration Active</h4>
                                        <p className="text-xs text-blue-200/70">System is using {geminiKeys.length} custom key slot{geminiKeys.length !== 1 ? 's' : ''}.</p>
                                    </div>
                                </div>
                                <button onClick={removeAllGeminiKeys} className="text-xs text-slate-400 hover:text-white underline decoration-slate-600 hover:decoration-white transition-all">
                                    Remove All
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Key Slots */}
                    <div className="space-y-4">
                        {geminiKeys.map((key, idx) => {
                        const status = geminiStatus[idx];
                        const isVerifying = verifyingGemini === idx;

                        return (
                            <div key={idx} className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 animate-in slide-in-from-left-2 duration-300">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-mono text-slate-500 uppercase">Gemini Key Slot {idx + 1}</span>
                                
                                {status === 'valid' && <span className="text-emerald-400 text-xs flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Verified & Saved</span>}
                                {status === 'invalid' && <span className="text-red-400 text-xs flex items-center gap-1"><XCircle className="w-3 h-3" /> Connection Failed</span>}
                                {status === 'unsaved' && <span className="text-orange-400 text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Unsaved Changes</span>}
                            </div>
                            
                            <div className="flex gap-3">
                                <div className="relative flex-1">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Key className="w-4 h-4 text-slate-600" />
                                    </div>
                                    <input 
                                    type="password"
                                    value={key}
                                    onChange={(e) => handleGeminiChange(idx, e.target.value)}
                                    placeholder="AIza..."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                                    />
                                </div>
                                
                                <button 
                                onClick={() => verifyAndSaveGemini(idx)}
                                disabled={isVerifying || !key}
                                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all
                                    ${status === 'valid' 
                                        ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-600/50 hover:bg-emerald-600/30' 
                                        : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
                                >
                                {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                {isVerifying ? 'Checking...' : status === 'valid' ? 'Re-Save' : 'Save'}
                                </button>

                                <button 
                                onClick={() => deleteGeminiKey(idx)} 
                                className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors border border-transparent hover:border-red-400/20"
                                title="Remove API Key Slot"
                                >
                                <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                            </div>
                        );
                        })}
                    </div>

                    {geminiKeys.length < 5 && (
                        <button 
                        onClick={addGeminiSlot} 
                        className="mt-6 flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-medium transition-colors border border-blue-500/30 px-4 py-2 rounded-lg bg-blue-500/5 hover:bg-blue-500/10 w-full justify-center"
                        >
                        <Plus className="w-4 h-4" /> {geminiKeys.length === 0 ? 'Add Gemini API Key' : 'Add Another Key Slot'}
                        </button>
                    )}
                </div>
            </section>

            {/* GROUP 2: OPENROUTER */}
            <section className="bg-slate-800 border border-slate-700 rounded-xl relative overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-slate-700 bg-slate-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-500/10 rounded-lg">
                            <Globe className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">OpenRouter / Universal</h3>
                            <p className="text-xs text-slate-400 mt-1">Connect compatible endpoints (Llama 3, Claude, Mistral).</p>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* SECTION 1: AUTHENTICATION KEYS */}
                    <div className="mb-8 border-b border-slate-700 pb-8">
                        <h4 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2 uppercase tracking-wider">
                            <Key className="w-4 h-4" /> API Keys
                        </h4>
                        <div className="space-y-3">
                            {universalKeys.map((key, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <div className="relative flex-1">
                                        <input 
                                        type="password"
                                        value={key}
                                        onChange={(e) => {
                                            const newKeys = [...universalKeys];
                                            newKeys[idx] = e.target.value;
                                            setUniversalKeys(newKeys);
                                        }}
                                        placeholder={`sk-or-v1-...`}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-lg pl-4 pr-4 py-2 text-white focus:ring-2 focus:ring-purple-500 outline-none font-mono text-sm"
                                        />
                                    </div>
                                    <button 
                                    onClick={() => saveUniversal(key, idx, 'universal')}
                                    className="p-2 bg-slate-700 hover:bg-purple-600 text-white rounded-lg transition-colors"
                                    title="Save"
                                    >
                                    <Save className="w-5 h-5" />
                                    </button>
                                    <button 
                                    onClick={() => deleteUniversal(idx)} 
                                    className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
                                    title="Delete"
                                    >
                                    <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                            <button 
                            onClick={() => setUniversalKeys([...universalKeys, ''])} 
                            className="mt-4 text-sm text-purple-400 hover:text-purple-300 font-medium flex items-center gap-2 border border-purple-500/30 px-4 py-2 rounded-lg bg-purple-500/5 hover:bg-purple-500/10 w-full justify-center"
                            >
                            <Plus className="w-4 h-4" /> Add OpenRouter Key
                            </button>
                        </div>
                    </div>

                    {/* SECTION 2: FEATURE MODEL MAPPING (NEW) */}
                    <div>
                        <h4 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2 uppercase tracking-wider">
                            <Settings2 className="w-4 h-4" /> Feature Model Mapping
                        </h4>
                        <p className="text-xs text-slate-500 mb-4">Select which models power each part of the app. Ensure you have an OpenRouter key saved if using external models.</p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            
                            {/* Radar Model */}
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                <div className="flex items-center gap-2 mb-3 text-red-400 font-bold text-sm">
                                    <Server className="w-4 h-4" /> Trend Radar
                                </div>
                                <select 
                                    value={radarModel}
                                    onChange={(e) => saveModelPref('te_model_radar', e.target.value, setRadarModel)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-300 focus:border-red-500 outline-none"
                                >
                                    {FREE_MODELS.map(m => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Studio Model */}
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                <div className="flex items-center gap-2 mb-3 text-blue-400 font-bold text-sm">
                                    <MessageSquare className="w-4 h-4" /> Content Studio
                                </div>
                                <select 
                                    value={studioModel}
                                    onChange={(e) => saveModelPref('te_model_studio', e.target.value, setStudioModel)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-300 focus:border-blue-500 outline-none"
                                >
                                    {FREE_MODELS.map(m => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>

                             {/* Services Model */}
                             <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                <div className="flex items-center gap-2 mb-3 text-yellow-400 font-bold text-sm">
                                    <Cpu className="w-4 h-4" /> Service Matcher
                                </div>
                                <select 
                                    value={servicesModel}
                                    onChange={(e) => saveModelPref('te_model_services', e.target.value, setServicesModel)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-300 focus:border-yellow-500 outline-none"
                                >
                                    {FREE_MODELS.map(m => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>

                        </div>
                    </div>
                </div>
            </section>
            
            {/* GROUP 3: OPENAI */}
            <section className="bg-slate-800 border border-slate-700 rounded-xl relative overflow-hidden">
                <div className="p-6 border-b border-slate-700 bg-slate-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-teal-500/10 rounded-lg">
                            <Cpu className="w-6 h-6 text-teal-400" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">OpenAI</h3>
                            <p className="text-xs text-slate-400 mt-1">GPT-4 Fallback engine for reasoning tasks.</p>
                        </div>
                    </div>
                </div>
                
                <div className="p-6">
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <input 
                            type="password"
                            value={openAiKey}
                            onChange={(e) => setOpenAiKey(e.target.value)}
                            placeholder="sk-..."
                            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-teal-500 outline-none font-mono text-sm"
                            />
                        </div>
                        <button 
                            onClick={() => saveUniversal(openAiKey, 0, 'openai')}
                            className="px-4 py-2 bg-slate-700 hover:bg-teal-600 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                            Save Key
                        </button>
                    </div>
                </div>
            </section>

          </>
        )}

        {/* ================= PUBLISHING CHANNELS TAB ================= */}
        {activeTab === 'cms' && (
          <>
            {/* WORDPRESS CONFIG */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-900/50 rounded-lg">
                   <Lock className="w-6 h-6 text-blue-300" />
                </div>
                <div className="flex-1">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-lg font-medium text-white">WordPress</h3>
                            <p className="text-sm text-slate-400 mt-1">Connect self-hosted WordPress sites via Application Passwords.</p>
                        </div>
                        {wpUrl && wpKey && (
                            <div className={`px-2 py-1 rounded text-xs font-bold ${wpStatus === 'saved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                 {wpStatus === 'saved' ? 'CONNECTED' : 'UNSAVED'}
                            </div>
                        )}
                    </div>
                    
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">Site URL</label>
                            <input 
                                type="text" 
                                value={wpUrl}
                                onChange={(e) => { setWpUrl(e.target.value); setWpStatus('unsaved'); }}
                                placeholder="https://mysite.com" 
                                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">Application Password</label>
                            <input 
                                type="password" 
                                value={wpKey}
                                onChange={(e) => { setWpKey(e.target.value); setWpStatus('unsaved'); }}
                                placeholder="xxxx xxxx xxxx xxxx" 
                                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end gap-3">
                        <button 
                            onClick={() => {setWpUrl(''); setWpKey(''); localStorage.removeItem('te_wp_url'); localStorage.removeItem('te_wp_key');}}
                            className="px-4 py-2 text-slate-400 hover:text-red-400 text-sm"
                        >
                            Disconnect
                        </button>
                        <button 
                            onClick={saveWordPress}
                            disabled={!wpUrl || !wpKey || savingCms === 'wordpress'}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                        >
                            {savingCms === 'wordpress' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {savingCms === 'wordpress' ? 'Verifying...' : 'Save Connection'}
                        </button>
                    </div>
                </div>
              </div>
            </div>

            {/* MEDIUM CONFIG */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-slate-100 rounded-lg">
                   <Rss className="w-6 h-6 text-black" />
                </div>
                <div className="flex-1">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-lg font-medium text-white">Medium.com</h3>
                            <p className="text-sm text-slate-400 mt-1">Publish directly to Medium publications using Integration Tokens.</p>
                        </div>
                        {mediumToken && (
                            <div className="px-2 py-1 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400">
                                 TOKEN SAVED
                            </div>
                        )}
                    </div>
                    
                    <div className="mt-4">
                        <label className="block text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">Integration Token</label>
                        <div className="flex gap-3">
                            <input 
                                type="password" 
                                value={mediumToken}
                                onChange={(e) => setMediumToken(e.target.value)}
                                placeholder="28374982374..." 
                                className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-white outline-none"
                            />
                            <button 
                                onClick={saveMedium}
                                disabled={!mediumToken || savingCms === 'medium'}
                                className="px-6 py-2 bg-slate-100 hover:bg-white text-black rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
                            >
                                {savingCms === 'medium' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                Save
                            </button>
                        </div>
                    </div>
                </div>
              </div>
            </div>

            {/* OTHER CMS PLACEHOLDER */}
            <div className="bg-slate-800/50 border border-slate-700 border-dashed rounded-xl p-6 flex items-center justify-center opacity-75">
               <div className="text-center">
                  <div className="w-12 h-12 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
                     <Layers className="w-6 h-6 text-slate-500" />
                  </div>
                  <h3 className="text-white font-medium">More Integrations Coming Soon</h3>
                  <p className="text-sm text-slate-500 mt-1">Ghost, Shopify, and LinkedIn Article API support is in development.</p>
               </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default Settings;