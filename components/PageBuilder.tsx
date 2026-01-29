import React, { useState, useEffect } from 'react';
import { PageBuilderContext } from '../types';
import { generateLandingPageCode, PageGenerationConfig } from '../services/geminiService';
import { Layout, Play, Code, Eye, Download, Copy, Check, Globe, MousePointerClick, RefreshCw, Smartphone, Monitor, Palette, Layers, ToggleLeft, ToggleRight, Type, PenTool, Image as ImageIcon, Plus, Trash2, Scissors } from 'lucide-react';

interface PageBuilderProps {
  initialContext?: PageBuilderContext;
}

interface CTA {
    text: string;
    url: string;
}

const PageBuilder: React.FC<PageBuilderProps> = ({ initialContext }) => {
  // Configuration State
  const [serviceName, setServiceName] = useState(initialContext?.serviceName || '');
  const [description, setDescription] = useState(initialContext?.description || '');
  const [audience, setAudience] = useState(initialContext?.targetAudience || '');
  
  // Site Config
  const [siteName, setSiteName] = useState('');
  const [siteUrl, setSiteUrl] = useState('#');
  
  // Multiple CTAs
  const [ctas, setCtas] = useState<CTA[]>([{ text: 'Get Started', url: '#' }]);

  // Design System
  const [theme, setTheme] = useState('modern_blue');
  const [designStyle, setDesignStyle] = useState('clean');
  const [accentColor, setAccentColor] = useState('#4f46e5'); // Default Indigo
  const [heroLayout, setHeroLayout] = useState<'split' | 'center' | 'minimal' | 'cover'>('split');
  const [fontStyle, setFontStyle] = useState<'sans' | 'serif' | 'mono'>('sans');
  const [customInstruction, setCustomInstruction] = useState('');
  
  // Structure Toggles
  const [showNav, setShowNav] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
  const [showTestimonials, setShowTestimonials] = useState(true);
  const [showFaq, setShowFaq] = useState(true);
  const [showContact, setShowContact] = useState(true);
  const [showPricing, setShowPricing] = useState(false);

  // Generation State
  const [generatedCode, setGeneratedCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [showSectionCopy, setShowSectionCopy] = useState(false);

  // Auto-fill site name if service name exists
  useEffect(() => {
    if (serviceName && !siteName) {
        setSiteName(serviceName);
    }
  }, [serviceName]);

  const handleGenerate = async () => {
      setIsGenerating(true);
      const context: PageBuilderContext = {
          serviceName,
          description,
          targetAudience: audience,
          uniqueSellingPoint: initialContext?.uniqueSellingPoint || description
      };

      const config: PageGenerationConfig = {
          theme,
          designStyle,
          accentColor,
          heroLayout,
          fontStyle,
          customInstruction,
          ctas,
          sections: {
              nav: showNav,
              footer: showFooter,
              testimonials: showTestimonials,
              faq: showFaq,
              contact: showContact,
              pricing: showPricing
          }
      };

      try {
          // Note: ctaText and siteUrl are now handled via the ctas array mostly, but siteUrl kept for primary fallback
          const code = await generateLandingPageCode(context, siteName, siteUrl, config);
          setGeneratedCode(code);
          setViewMode('preview');
      } catch (e) {
          console.error(e);
      } finally {
          setIsGenerating(false);
      }
  };

  const handleCopy = () => {
      navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  };

  const extractSection = (sectionName: string) => {
      // Regex matches <!-- SECTION: NAME --> ... <!-- END SECTION: NAME -->
      const regex = new RegExp(`<!-- SECTION: ${sectionName} -->([\\s\\S]*?)<!-- END SECTION: ${sectionName} -->`, 'i');
      const match = generatedCode.match(regex);
      return match ? match[1].trim() : null;
  };

  const copySection = (sectionName: string) => {
      const code = extractSection(sectionName);
      if (code) {
          navigator.clipboard.writeText(code);
          alert(`Copied ${sectionName} section!`);
          setShowSectionCopy(false);
      } else {
          alert(`Could not find section: ${sectionName}. Try regenerating.`);
      }
  };

  const handleDownload = () => {
      const blob = new Blob([generatedCode], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${siteName.replace(/\s+/g, '-').toLowerCase()}-landing.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  const addCta = () => setCtas([...ctas, { text: 'Learn More', url: '#' }]);
  const updateCta = (idx: number, field: keyof CTA, val: string) => {
      const newCtas = [...ctas];
      newCtas[idx][field] = val;
      setCtas(newCtas);
  };
  const removeCta = (idx: number) => setCtas(ctas.filter((_, i) => i !== idx));

  const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
      <button 
        onClick={() => onChange(!checked)}
        className="flex items-center justify-between w-full p-2 rounded hover:bg-slate-800 transition-colors group"
      >
          <span className="text-xs text-slate-400 group-hover:text-slate-300">{label}</span>
          {checked ? <ToggleRight className="w-5 h-5 text-indigo-400" /> : <ToggleLeft className="w-5 h-5 text-slate-600" />}
      </button>
  );

  return (
    <div className="flex h-screen bg-slate-900 text-slate-100 overflow-hidden">
        {/* Left Sidebar: Controls */}
        <div className="w-96 border-r border-slate-800 flex flex-col bg-slate-900 z-10 shadow-xl">
            <div className="p-6 border-b border-slate-800">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Layout className="w-6 h-6 text-indigo-400" /> Page Builder
                </h2>
                <p className="text-xs text-slate-500 mt-1">Generate high-converting landing pages instantly.</p>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                
                {/* Section: Service Context */}
                <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Globe className="w-3 h-3" /> Core Context
                    </h3>
                    
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Service Name</label>
                        <input 
                            type="text" 
                            value={serviceName}
                            onChange={(e) => setServiceName(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Description / USP</label>
                        <textarea 
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 outline-none h-20 resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Target Audience</label>
                        <input 
                            type="text" 
                            value={audience}
                            onChange={(e) => setAudience(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 outline-none"
                        />
                    </div>
                </div>

                <div className="h-px bg-slate-800"></div>

                {/* Section: CTAs */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <MousePointerClick className="w-3 h-3" /> Calls to Action
                        </h3>
                        <button onClick={addCta} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Add
                        </button>
                    </div>

                    <div className="space-y-3">
                        {ctas.map((cta, idx) => (
                            <div key={idx} className="bg-slate-800 border border-slate-700 p-2 rounded-lg flex gap-2 items-start">
                                <div className="flex-1 space-y-2">
                                    <input 
                                        type="text" 
                                        value={cta.text}
                                        onChange={(e) => updateCta(idx, 'text', e.target.value)}
                                        placeholder="Button Text"
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs focus:border-indigo-500 outline-none"
                                    />
                                    <input 
                                        type="text" 
                                        value={cta.url}
                                        onChange={(e) => updateCta(idx, 'url', e.target.value)}
                                        placeholder="https://..."
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs focus:border-indigo-500 outline-none"
                                    />
                                </div>
                                {ctas.length > 1 && (
                                    <button onClick={() => removeCta(idx)} className="text-slate-500 hover:text-red-400 p-1">
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="h-px bg-slate-800"></div>

                {/* Section: Design System */}
                <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Palette className="w-3 h-3" /> Design System
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1">Color Theme</label>
                            <select 
                                value={theme}
                                onChange={(e) => setTheme(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-sm focus:border-indigo-500 outline-none cursor-pointer"
                            >
                                <option value="modern_blue">Modern Blue</option>
                                <option value="emerald_growth">Emerald Growth</option>
                                <option value="midnight_dark">Midnight Dark</option>
                                <option value="sunset_vibrant">Sunset Vibrant</option>
                                <option value="minimal_mono">Minimal Mono</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1">Style</label>
                            <select 
                                value={designStyle}
                                onChange={(e) => setDesignStyle(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-sm focus:border-indigo-500 outline-none cursor-pointer"
                            >
                                <option value="clean">Clean & SaaS</option>
                                <option value="bold">Bold & Brutalist</option>
                                <option value="elegant">Elegant / Corp</option>
                                <option value="playful">Playful / Startup</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1">Accent Color</label>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="color" 
                                    value={accentColor}
                                    onChange={(e) => setAccentColor(e.target.value)}
                                    className="h-9 w-9 bg-transparent border-0 p-0 cursor-pointer rounded overflow-hidden"
                                />
                                <input 
                                    type="text"
                                    value={accentColor}
                                    onChange={(e) => setAccentColor(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-xs focus:border-indigo-500 outline-none font-mono"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1">Typography</label>
                            <select 
                                value={fontStyle}
                                onChange={(e) => setFontStyle(e.target.value as any)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-sm focus:border-indigo-500 outline-none cursor-pointer"
                            >
                                <option value="sans">Modern Sans</option>
                                <option value="serif">Classic Serif</option>
                                <option value="mono">Tech Mono</option>
                            </select>
                        </div>
                    </div>

                     <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Hero Layout</label>
                        <div className="grid grid-cols-4 gap-2">
                            {[
                                { id: 'split', icon: <Layout className="w-4 h-4"/>, label: 'Split' },
                                { id: 'center', icon: <Type className="w-4 h-4"/>, label: 'Center' },
                                { id: 'cover', icon: <ImageIcon className="w-4 h-4"/>, label: 'Cover' },
                                { id: 'minimal', icon: <MousePointerClick className="w-4 h-4"/>, label: 'Mini' }
                            ].map(layout => (
                                <button
                                    key={layout.id}
                                    onClick={() => setHeroLayout(layout.id as any)}
                                    className={`p-2 rounded border flex flex-col items-center gap-1 transition-colors ${heroLayout === layout.id ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                                    title={layout.label}
                                >
                                    {layout.icon}
                                    <span className="text-[9px]">{layout.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Brand Name</label>
                        <input 
                            type="text" 
                            value={siteName}
                            onChange={(e) => setSiteName(e.target.value)}
                            placeholder="e.g. Acme Corp"
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 outline-none"
                        />
                    </div>
                </div>

                <div className="h-px bg-slate-800"></div>

                {/* Section: Page Structure */}
                <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-2">
                        <Layers className="w-3 h-3" /> Page Structure
                    </h3>
                    <Toggle checked={showNav} onChange={setShowNav} label="Header / Navigation" />
                    <Toggle checked={showPricing} onChange={setShowPricing} label="Pricing Section" />
                    <Toggle checked={showTestimonials} onChange={setShowTestimonials} label="Social Proof / Testimonials" />
                    <Toggle checked={showFaq} onChange={setShowFaq} label="FAQ Section" />
                    <Toggle checked={showContact} onChange={setShowContact} label="Contact / Lead Form" />
                    <Toggle checked={showFooter} onChange={setShowFooter} label="Footer" />
                </div>
                
                 <div className="h-px bg-slate-800"></div>
                 
                 {/* Custom Instructions */}
                 <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-2">
                        <PenTool className="w-3 h-3" /> Custom Instructions
                    </h3>
                    <textarea 
                        value={customInstruction}
                        onChange={(e) => setCustomInstruction(e.target.value)}
                        placeholder="e.g. Make buttons rounded, use dark mode, add a gradient background to hero..."
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:border-indigo-500 outline-none h-16 resize-none"
                    />
                 </div>

            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900">
                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !serviceName}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isGenerating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                    {isGenerating ? 'Building Page...' : 'Generate Code'}
                </button>
            </div>
        </div>

        {/* Right Area: Preview/Code */}
        <div className="flex-1 flex flex-col bg-slate-950 relative">
            
            {/* Toolbar */}
            <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900">
                <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
                    <button 
                        onClick={() => setViewMode('preview')}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-colors ${viewMode === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                        <Eye className="w-4 h-4" /> Preview
                    </button>
                    <button 
                        onClick={() => setViewMode('code')}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-colors ${viewMode === 'code' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                        <Code className="w-4 h-4" /> Source
                    </button>
                </div>

                {viewMode === 'preview' && (
                     <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
                        <button 
                            onClick={() => setPreviewDevice('desktop')}
                            className={`p-1.5 rounded-md transition-colors ${previewDevice === 'desktop' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white'}`}
                            title="Desktop View"
                        >
                            <Monitor className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => setPreviewDevice('mobile')}
                            className={`p-1.5 rounded-md transition-colors ${previewDevice === 'mobile' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white'}`}
                            title="Mobile View"
                        >
                            <Smartphone className="w-4 h-4" />
                        </button>
                     </div>
                )}

                <div className="flex gap-2 relative">
                    {/* Copy Section Dropdown */}
                    <div className="relative">
                        <button 
                            onClick={() => setShowSectionCopy(!showSectionCopy)}
                            disabled={!generatedCode}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-transparent hover:border-slate-700"
                            title="Copy Specific Sections"
                        >
                            <Scissors className="w-5 h-5" />
                        </button>
                        {showSectionCopy && (
                            <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
                                <div className="p-2 text-xs font-bold text-slate-500 border-b border-slate-700">Copy Section</div>
                                <button onClick={() => copySection('HEADER')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Header / Nav</button>
                                <button onClick={() => copySection('HERO')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Hero</button>
                                <button onClick={() => copySection('FEATURES')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Features</button>
                                <button onClick={() => copySection('PRICING')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Pricing</button>
                                <button onClick={() => copySection('TESTIMONIALS')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Testimonials</button>
                                <button onClick={() => copySection('FAQ')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">FAQ</button>
                                <button onClick={() => copySection('CONTACT')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">Contact</button>
                                <button onClick={() => copySection('FOOTER')} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white border-t border-slate-700">Footer</button>
                            </div>
                        )}
                    </div>

                    <button 
                        onClick={handleCopy}
                        disabled={!generatedCode}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        title="Copy All Code"
                    >
                        {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                    </button>
                    <button 
                        onClick={handleDownload}
                        disabled={!generatedCode}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                        <Download className="w-4 h-4" /> Export HTML
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden bg-slate-950 flex items-center justify-center p-4">
                {!generatedCode ? (
                    <div className="text-center text-slate-500">
                        <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-800">
                            <Layout className="w-8 h-8 opacity-50" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-300">Ready to Build</h3>
                        <p className="max-w-xs mx-auto mt-2 text-sm">Configure your page settings on the left and click Generate.</p>
                    </div>
                ) : (
                    <>
                        {viewMode === 'preview' ? (
                            <div className={`transition-all duration-300 bg-white shadow-2xl overflow-hidden ${previewDevice === 'mobile' ? 'w-[375px] h-[667px] rounded-3xl border-8 border-slate-800' : 'w-full h-full rounded-lg border border-slate-800'}`}>
                                <iframe 
                                    srcDoc={generatedCode}
                                    title="Preview"
                                    className="w-full h-full bg-white"
                                    sandbox="allow-scripts"
                                />
                            </div>
                        ) : (
                            <div className="w-full h-full bg-slate-900 rounded-lg border border-slate-800 p-4 overflow-auto custom-scrollbar">
                                <pre className="font-mono text-sm text-blue-300 whitespace-pre-wrap">
                                    {generatedCode}
                                </pre>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    </div>
  );
};

export default PageBuilder;