import React, { useState, useEffect, useRef } from 'react';
import { generateAdvancedOutline, generateContentFromAdvancedOutline, generateSocialAssets, generateImagePrompt, generateImage, refineContent, OutlineSection } from '../services/geminiService';
import { publishToWordPress } from '../services/wordpressService';
import { Wand2, Save, Send, RefreshCw, Copy, Check, Download, AlertTriangle, CheckCircle, BarChart3, Twitter, Linkedin, Image as ImageIcon, FileText, Share2, PenTool, ArrowRight, LayoutList, Sparkles, FileType, Code, Printer, Maximize2, Minimize2, Languages, Users, Target, Mic, GripVertical, Trash2, Plus, ArrowUp, ArrowDown, Scissors, AlignLeft, Bot, Eraser } from 'lucide-react';
import { ContentDraft } from '../types';
import { jsPDF } from "jspdf";

interface ContentStudioProps {
  initialTopic?: string;
}

interface SeoAnalysisResult {
  score: number;
  wordCount: number;
  readability: 'Simple' | 'Moderate' | 'Complex';
  keywordDensity: number;
  sentiment: 'Neutral' | 'Positive' | 'Negative';
  recommendations: string[];
}

interface SocialAssets {
    twitterThread: string[];
    linkedinPost: string;
    imagePrompt: string;
}

type EditorTab = 'article' | 'twitter' | 'linkedin' | 'art';
type WorkflowStep = 'setup' | 'outline' | 'editor';

const ContentStudio: React.FC<ContentStudioProps> = ({ initialTopic }) => {
  // Workflow State
  const [step, setStep] = useState<WorkflowStep>('setup');

  // Advanced Configuration
  const [topic, setTopic] = useState(initialTopic || '');
  const [tone, setTone] = useState('Professional & Authoritative');
  const [length, setLength] = useState('Medium');
  const [keywords, setKeywords] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [language, setLanguage] = useState('English');
  const [cta, setCta] = useState('');
  
  // Content States
  const [outlineSections, setOutlineSections] = useState<OutlineSection[]>([]);
  const [generatedContent, setGeneratedContent] = useState('');
  
  // Loading States
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [isGeneratingArticle, setIsGeneratingArticle] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRepurposing, setIsRepurposing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);

  // Results & UI
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [socialAssets, setSocialAssets] = useState<SocialAssets | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('article');
  const [seoAnalysis, setSeoAnalysis] = useState<SeoAnalysisResult | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  // Visuals State
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // Auto-analyze when content changes
  useEffect(() => {
    if (generatedContent) {
      analyzeContent(generatedContent);
    }
  }, [generatedContent, keywords]);

  const analyzeContent = (text: string) => {
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const wordCount = words.length;
    
    // 1. Keyword Density
    const targetKeywords = keywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
    let keywordHits = 0;
    
    if (targetKeywords.length > 0) {
        const textLower = text.toLowerCase();
        targetKeywords.forEach(k => {
            const regex = new RegExp(k, 'g'); 
            const matches = textLower.match(regex);
            if (matches) keywordHits += matches.length;
        });
    }
    const keywordDensity = wordCount > 0 ? (keywordHits / wordCount) * 100 : 0;

    // 2. Readability
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgWordsPerSentence = sentences.length > 0 ? wordCount / sentences.length : 0;
    let readability: 'Simple' | 'Moderate' | 'Complex' = 'Moderate';
    if (avgWordsPerSentence < 12) readability = 'Simple';
    if (avgWordsPerSentence > 20) readability = 'Complex';

    // 3. Structure Check
    const h1Count = (text.match(/^# /gm) || []).length;
    const h2Count = (text.match(/^## /gm) || []).length;

    // 4. Scoring Algorithm
    let score = 100;
    const recs: string[] = [];

    if (wordCount < 300) { score -= 20; recs.push("Content is too short for SEO."); }
    if (targetKeywords.length > 0 && keywordDensity < 0.5) { score -= 15; recs.push("Low keyword density."); }
    if (h2Count === 0) { score -= 15; recs.push("Add subheadings (H2)."); }
    if (readability === 'Complex') { score -= 10; recs.push("Shorten sentences."); }

    setSeoAnalysis({
        score: Math.max(0, score),
        wordCount,
        readability,
        keywordDensity,
        sentiment: 'Positive',
        recommendations: recs
    });
  };

  const handleGenerateOutline = async () => {
    if (!topic) return;
    setIsGeneratingOutline(true);
    try {
        const result = await generateAdvancedOutline(topic, keywords, tone, targetAudience || 'General Audience', language);
        setOutlineSections(result);
        setStep('outline');
    } catch (e) {
        console.error(e);
    } finally {
        setIsGeneratingOutline(false);
    }
  };

  const handleOutlineChange = (index: number, field: keyof OutlineSection, value: any) => {
      const newSections = [...outlineSections];
      // @ts-ignore
      newSections[index][field] = value;
      setOutlineSections(newSections);
  };

  const addOutlineSection = () => {
      setOutlineSections([...outlineSections, { heading: "New Section", points: [], instruction: "" }]);
  };

  const removeOutlineSection = (index: number) => {
      setOutlineSections(outlineSections.filter((_, i) => i !== index));
  };

  const moveOutlineSection = (index: number, direction: -1 | 1) => {
      if ((index === 0 && direction === -1) || (index === outlineSections.length - 1 && direction === 1)) return;
      const newSections = [...outlineSections];
      const temp = newSections[index];
      newSections[index] = newSections[index + direction];
      newSections[index + direction] = temp;
      setOutlineSections(newSections);
  };

  const handleGenerateFullArticle = async () => {
    if (outlineSections.length === 0) return;
    setIsGeneratingArticle(true);
    setPublishedUrl(null);
    setSocialAssets(null);
    setActiveTab('article');
    try {
      const content = await generateContentFromAdvancedOutline(topic, outlineSections, tone, length, language, cta);
      setGeneratedContent(content);
      setStep('editor');
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingArticle(false);
    }
  };

  const handleAiRefine = async (instruction: string) => {
      const selection = window.getSelection();
      const text = selection?.toString();
      if (!text || !generatedContent) {
          if (instruction.includes('Insert')) {
             // Handle insertion without selection
             const context = generatedContent;
             setIsRefining(true);
             const newText = await refineContent("", instruction, context);
             setGeneratedContent(prev => prev + "\n\n" + newText);
             setIsRefining(false);
             return;
          }
          alert("Please highlight text to refine.");
          return;
      }

      setIsRefining(true);
      try {
          const refinedText = await refineContent(text, instruction, generatedContent);
          const newContent = generatedContent.replace(text, refinedText);
          setGeneratedContent(newContent);
          // Optional: Clear selection
          if (selection) selection.removeAllRanges();
      } catch (e) {
          console.error(e);
      } finally {
          setIsRefining(false);
      }
  };

  const handleRepurpose = async () => {
      if (!generatedContent) return;
      setIsRepurposing(true);
      try {
          const assets = await generateSocialAssets(generatedContent);
          setSocialAssets(assets);
          setImagePrompt(assets.imagePrompt);
          setActiveTab('twitter');
      } catch (e) {
          console.error(e);
      } finally {
          setIsRepurposing(false);
      }
  };

  const handleGeneratePromptOnly = async () => {
    if (!generatedContent) return;
    setIsGeneratingPrompt(true);
    try {
      const p = await generateImagePrompt(generatedContent);
      setImagePrompt(p);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleGenerateImageOnly = async () => {
    if (!imagePrompt) return;
    setIsGeneratingImage(true);
    try {
        const img = await generateImage(imagePrompt);
        if (img) setGeneratedImage(img);
        else alert("Image generation failed. Ensure you have a valid Gemini API key.");
    } catch (e) {
        alert("Image generation failed. Ensure your API key supports Gemini Image models.");
    } finally {
        setIsGeneratingImage(false);
    }
  };

  const handlePublish = async () => {
    if (!generatedContent) return;
    setIsPublishing(true);
    
    const mockDraft: ContentDraft = {
      id: Date.now().toString(),
      title: topic,
      topic: topic,
      status: 'generated',
      content: generatedContent,
      seoScore: seoAnalysis?.score || 0,
      keywords: keywords.split(',').map(k => k.trim()),
      targetAudience: 'General'
    };

    const result = await publishToWordPress(mockDraft, 'https://my-wordpress-site.com');
    if (result.success) {
        setPublishedUrl(result.url || null);
    }
    setIsPublishing(false);
  };

  const copyToClipboard = () => {
    let contentToCopy = '';
    if (activeTab === 'article') contentToCopy = generatedContent;
    if (activeTab === 'twitter' && socialAssets) contentToCopy = socialAssets.twitterThread.join('\n\n---\n\n');
    if (activeTab === 'linkedin' && socialAssets) contentToCopy = socialAssets.linkedinPost;
    if (activeTab === 'art') contentToCopy = imagePrompt;

    navigator.clipboard.writeText(contentToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const convertMdToHtml = (md: string) => {
    // Basic Markdown to HTML conversion for export purposes
    let html = md
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
        .replace(/\*(.*)\*/gim, '<em>$1</em>')
        .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
        .replace(/^- (.*$)/gim, '<li>$1</li>')
        .replace(/\n/gim, '<br />');
    
    // Wrap lists roughly
    html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>').replace(/<\/ul><ul>/gim, '');
    
    return html;
  };

  const handleDownload = (format: 'txt' | 'md' | 'pdf' | 'doc' | 'html') => {
    if (!generatedContent) return;
    const safeTitle = topic.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'draft';

    if (format === 'pdf') {
        try {
            const doc = new jsPDF();
            doc.setFont("helvetica");
            doc.setFontSize(18);
            doc.text(topic, 15, 20);
            
            doc.setFontSize(12);
            // Split text to fit page
            const pageWidth = 180; // A4 width minus margins
            const lines = doc.splitTextToSize(generatedContent, pageWidth);
            
            let y = 30;
            lines.forEach((line: string) => {
                if (y > 280) { // New page
                    doc.addPage();
                    y = 20;
                }
                doc.text(line, 15, y);
                y += 7;
            });
            doc.save(`${safeTitle}.pdf`);
            setShowExportMenu(false);
            return;
        } catch(e) {
            console.error("PDF Export failed", e);
            alert("Could not generate PDF.");
            return;
        }
    }

    let content = generatedContent;
    let mimeType = 'text/plain';
    let extension = format;

    if (format === 'html') {
        const htmlBody = convertMdToHtml(generatedContent);
        content = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${topic}</title>
<style>body { font-family: system-ui, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; color: #333; }</style>
</head>
<body>
${htmlBody}
</body>
</html>`;
        mimeType = 'text/html';
    }

    if (format === 'doc') {
        const htmlBody = convertMdToHtml(generatedContent);
        content = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${topic}</title></head>
        <body>${htmlBody}</body>
        </html>`;
        mimeType = 'application/msword';
    }

    const element = document.createElement("a");
    const file = new Blob([content], {type: mimeType});
    element.href = URL.createObjectURL(file);
    element.download = `${safeTitle}.${extension}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setShowExportMenu(false);
  };

  const getScoreColor = (score: number) => {
      if (score >= 90) return 'text-emerald-400 border-emerald-500';
      if (score >= 70) return 'text-yellow-400 border-yellow-500';
      return 'text-red-400 border-red-500';
  };

  return (
    <div className="p-8 h-screen overflow-hidden flex flex-col">
      <div className="flex justify-between items-center mb-6 flex-shrink-0">
        <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            <PenTool className="w-8 h-8 text-blue-500" />
            Content Architect
        </h2>
        
        {/* Progress Stepper */}
        <div className="flex items-center gap-2 bg-slate-800 p-1.5 rounded-lg border border-slate-700">
            <div className={`px-4 py-1.5 rounded text-xs font-bold ${step === 'setup' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>1. Strategy</div>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <div className={`px-4 py-1.5 rounded text-xs font-bold ${step === 'outline' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>2. Outline</div>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <div className={`px-4 py-1.5 rounded text-xs font-bold ${step === 'editor' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>3. Editor</div>
        </div>
      </div>

      <div className="flex gap-6 h-full min-h-0">
        {/* LEFT COLUMN: Controls & SEO */}
        <div className="w-1/3 space-y-4 overflow-y-auto pr-2 custom-scrollbar pb-20">
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Target className="w-4 h-4" /> Strategy & Config
            </h3>
            
            {/* Primary Inputs */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Primary Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. The Future of AI Agents"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Target Audience</label>
              <div className="relative">
                  <Users className="w-4 h-4 text-slate-600 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="e.g. CTOs, New Moms, Gen Z..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm"
                  />
              </div>
            </div>

            {/* Language & Tone Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Language</label>
                <div className="relative">
                    <Languages className="w-4 h-4 text-slate-600 absolute left-3 top-2.5" />
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-2 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm appearance-none"
                    >
                        <option>English</option>
                        <option>Spanish</option>
                        <option>French</option>
                        <option>German</option>
                        <option>Portuguese</option>
                        <option>Mandarin</option>
                    </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm"
                >
                  <option>Professional</option>
                  <option>Casual</option>
                  <option>Technical</option>
                  <option>Persuasive</option>
                  <option>Story-driven</option>
                  <option>Controversial</option>
                </select>
              </div>
            </div>

            {/* Advanced SEO */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Target Keywords (CSV)</label>
              <textarea
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="automation, productivity, roi..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none h-16 resize-none text-sm"
              />
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Call to Action (CTA)</label>
                <input
                    type="text"
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    placeholder="e.g. Sign up for our newsletter..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none text-sm"
                />
            </div>

            {/* Dynamic Action Button based on Step */}
            {step === 'setup' && (
                <button
                    onClick={handleGenerateOutline}
                    disabled={isGeneratingOutline || !topic}
                    className="w-full py-3 rounded-lg flex items-center justify-center gap-2 font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition-all mt-4"
                >
                    {isGeneratingOutline ? <RefreshCw className="w-5 h-5 animate-spin" /> : <LayoutList className="w-5 h-5" />}
                    {isGeneratingOutline ? 'Designing Structure...' : 'Build Strategy'}
                </button>
            )}

            {step === 'outline' && (
                <div className="flex gap-2 mt-4">
                    <button
                        onClick={() => setStep('setup')}
                        className="px-4 py-3 rounded-lg bg-slate-700 text-slate-300 hover:text-white font-medium"
                    >
                        Back
                    </button>
                    <button
                        onClick={handleGenerateFullArticle}
                        disabled={isGeneratingArticle}
                        className="flex-1 py-3 rounded-lg flex items-center justify-center gap-2 font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition-all"
                    >
                        {isGeneratingArticle ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                        {isGeneratingArticle ? 'Writing Article...' : 'Generate Full Draft'}
                    </button>
                </div>
            )}
            
            {step === 'editor' && (
                 <button
                    onClick={() => setStep('setup')}
                    className="w-full py-3 rounded-lg bg-slate-700 text-slate-300 hover:text-white font-medium flex items-center justify-center gap-2 mt-4"
                 >
                    <RefreshCw className="w-4 h-4" /> Start New Draft
                 </button>
            )}
          </div>

          {/* SEO Health Card - Only visible in Editor */}
          {step === 'editor' && (
            <div className="bg-slate-800 border border-slate-700 p-5 rounded-xl animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5 text-blue-400" />
                    <h3 className="text-white font-medium">Live SEO Analysis</h3>
                </div>
                
                {generatedContent && seoAnalysis ? (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center ${getScoreColor(seoAnalysis.score)}`}>
                                <div className="text-center">
                                    <span className="text-xl font-bold block leading-none">{seoAnalysis.score}</span>
                                    <span className="text-[10px] uppercase font-medium">Score</span>
                                </div>
                            </div>
                            <div className="flex-1 ml-4 space-y-2">
                                <div className="flex justify-between text-xs text-slate-400 border-b border-slate-700 pb-1">
                                    <span>Density</span>
                                    <span className={seoAnalysis.keywordDensity >= 0.5 && seoAnalysis.keywordDensity <= 3 ? "text-emerald-400" : "text-yellow-400"}>
                                        {seoAnalysis.keywordDensity.toFixed(1)}%
                                    </span>
                                </div>
                                <div className="flex justify-between text-xs text-slate-400 border-b border-slate-700 pb-1">
                                    <span>Readability</span>
                                    <span className={seoAnalysis.readability === 'Simple' || seoAnalysis.readability === 'Moderate' ? "text-emerald-400" : "text-red-400"}>
                                        {seoAnalysis.readability}
                                    </span>
                                </div>
                                <div className="flex justify-between text-xs text-slate-400">
                                    <span>Words</span>
                                    <span className="text-blue-400">{seoAnalysis.wordCount}</span>
                                </div>
                            </div>
                        </div>

                        {/* Recommendations */}
                        <div className="pt-2">
                            <p className="text-xs font-medium text-slate-500 uppercase mb-2">Recommendations</p>
                            {seoAnalysis.recommendations.length === 0 ? (
                                <div className="flex items-center gap-2 text-emerald-400 text-sm bg-emerald-400/10 p-2 rounded">
                                    <CheckCircle className="w-4 h-4" />
                                    <span>Excellent optimization!</span>
                                </div>
                            ) : (
                                <ul className="space-y-2">
                                    {seoAnalysis.recommendations.map((rec, i) => (
                                        <li key={i} className="flex items-start gap-2 text-xs text-slate-300 bg-slate-900/50 p-2 rounded border border-slate-700/50">
                                            <AlertTriangle className="w-3 h-3 text-yellow-500 mt-0.5 flex-shrink-0" />
                                            <span>{rec}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-6 text-slate-500">
                        <p className="text-sm">Metrics available after generation.</p>
                    </div>
                )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: WORKSPACE */}
        <div className="w-2/3 bg-slate-800 border border-slate-700 rounded-xl flex flex-col overflow-hidden relative shadow-2xl">
          
          {/* STEP 1: EMPTY STATE */}
          {step === 'setup' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                  <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mb-6 ring-8 ring-slate-900/50 animate-pulse">
                      <LayoutList className="w-10 h-10 text-blue-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Configure Strategy</h3>
                  <p className="text-slate-400 max-w-md">
                      Define your audience, language, and goals on the left. We will architect a professional outline for you to approve.
                  </p>
              </div>
          )}

          {/* STEP 2: INTERACTIVE OUTLINE EDITOR */}
          {step === 'outline' && (
             <div className="flex-1 flex flex-col p-6 animate-in fade-in zoom-in duration-300 overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <LayoutList className="w-5 h-5 text-blue-400" />
                        Strategic Outline
                    </h3>
                    <button onClick={addOutlineSection} className="text-xs flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded transition-colors">
                        <Plus className="w-3 h-3" /> Add Section
                    </button>
                </div>

                <div className="space-y-4 pb-20">
                    {outlineSections.map((section, idx) => (
                        <div key={idx} className="bg-slate-900 border border-slate-700 p-4 rounded-lg group hover:border-blue-500/50 transition-colors">
                            <div className="flex items-start gap-3">
                                <div className="flex flex-col gap-1 mt-1 text-slate-600">
                                    <button onClick={() => moveOutlineSection(idx, -1)} className="hover:text-blue-400"><ArrowUp className="w-4 h-4" /></button>
                                    <GripVertical className="w-4 h-4 cursor-grab" />
                                    <button onClick={() => moveOutlineSection(idx, 1)} className="hover:text-blue-400"><ArrowDown className="w-4 h-4" /></button>
                                </div>
                                <div className="flex-1 space-y-3">
                                    <input 
                                        type="text" 
                                        value={section.heading}
                                        onChange={(e) => handleOutlineChange(idx, 'heading', e.target.value)}
                                        className="w-full bg-transparent text-lg font-bold text-white border-b border-transparent hover:border-slate-700 focus:border-blue-500 outline-none pb-1"
                                        placeholder="Section Heading"
                                    />
                                    <div>
                                        <label className="text-[10px] uppercase text-slate-500 font-bold">Key Points</label>
                                        <textarea 
                                            value={section.points.join('\n')}
                                            onChange={(e) => handleOutlineChange(idx, 'points', e.target.value.split('\n'))}
                                            className="w-full bg-slate-950/50 text-sm text-slate-300 p-2 rounded border border-slate-800 focus:border-blue-500 outline-none resize-none h-20"
                                            placeholder="One point per line..."
                                        />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Bot className="w-4 h-4 text-purple-400" />
                                        <input 
                                            type="text" 
                                            value={section.instruction || ''}
                                            onChange={(e) => handleOutlineChange(idx, 'instruction', e.target.value)}
                                            className="flex-1 bg-purple-900/10 text-xs text-purple-200 border border-purple-500/20 rounded px-2 py-1 focus:border-purple-500 outline-none"
                                            placeholder="Specific AI Instruction (e.g. 'Include a table here')"
                                        />
                                    </div>
                                </div>
                                <button onClick={() => removeOutlineSection(idx)} className="text-slate-600 hover:text-red-400 p-1">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
             </div>
          )}

          {/* STEP 3: FULL EDITOR WITH TOOLBAR */}
          {step === 'editor' && (
             <div className="flex flex-col h-full animate-in fade-in duration-500">
                {/* Tab Bar */}
                <div className="bg-slate-900/50 border-b border-slate-700 flex">
                    <button 
                        onClick={() => setActiveTab('article')}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'article' ? 'border-blue-500 text-white bg-slate-800' : 'border-transparent text-slate-400 hover:text-white'}`}
                    >
                        <FileText className="w-4 h-4" /> Professional Editor
                    </button>
                    <button 
                        onClick={() => setActiveTab('twitter')}
                        disabled={!socialAssets}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'twitter' ? 'border-blue-400 text-blue-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'} ${!socialAssets && 'opacity-50 cursor-not-allowed'}`}
                    >
                        <Twitter className="w-4 h-4" /> Threads
                    </button>
                    <button 
                        onClick={() => setActiveTab('linkedin')}
                        disabled={!socialAssets}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'linkedin' ? 'border-blue-600 text-blue-500 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'} ${!socialAssets && 'opacity-50 cursor-not-allowed'}`}
                    >
                        <Linkedin className="w-4 h-4" /> LinkedIn
                    </button>
                    <button 
                        onClick={() => setActiveTab('art')}
                        disabled={!generatedContent}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'art' ? 'border-purple-500 text-purple-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'} ${!generatedContent && 'opacity-50 cursor-not-allowed'}`}
                    >
                        <ImageIcon className="w-4 h-4" /> Visuals
                    </button>
                </div>

                {/* AI TOOLBAR (Only in Article Mode) */}
                {activeTab === 'article' && (
                    <div className="bg-slate-800 border-b border-slate-700 p-2 flex items-center gap-2 overflow-x-auto custom-scrollbar">
                        <div className="flex items-center gap-1 border-r border-slate-700 pr-2 mr-2">
                             <Bot className="w-5 h-5 text-purple-400" />
                             <span className="text-xs font-bold text-slate-500 uppercase">AI Commands</span>
                        </div>
                        
                        <button onClick={() => handleAiRefine('Rewrite this to be more professional')} className="toolbar-btn group" title="Select text to rewrite">
                            <RefreshCw className="w-3 h-3 group-hover:animate-spin" /> Rewrite
                        </button>
                        <button onClick={() => handleAiRefine('Expand on this in detail')} className="toolbar-btn" title="Select text to expand">
                            <Maximize2 className="w-3 h-3" /> Expand
                        </button>
                        <button onClick={() => handleAiRefine('Shorten this significantly')} className="toolbar-btn" title="Select text to shorten">
                            <Minimize2 className="w-3 h-3" /> Shorten
                        </button>
                        <button onClick={() => handleAiRefine('Simplify the language for a 5th grader')} className="toolbar-btn" title="Simplify language">
                            <Eraser className="w-3 h-3" /> Simplify
                        </button>
                        
                        <div className="h-6 w-px bg-slate-700 mx-2"></div>

                        <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Insert</span>
                        <button onClick={() => handleAiRefine('Insert a "Key Takeaways" summary box here')} className="toolbar-btn-sec">
                            Takeaways
                        </button>
                        <button onClick={() => handleAiRefine('Insert a Pros & Cons list here')} className="toolbar-btn-sec">
                            Pros/Cons
                        </button>
                        <button onClick={() => handleAiRefine('Insert an FAQ section based on this content')} className="toolbar-btn-sec">
                            FAQ
                        </button>
                        
                        {isRefining && <span className="ml-auto text-xs text-purple-400 animate-pulse flex items-center gap-2"><Sparkles className="w-3 h-3" /> AI Working...</span>}
                    </div>
                )}

                <div className="bg-slate-900/30 p-2 border-b border-slate-700 flex justify-between items-center px-4">
                    <span className="text-slate-500 text-xs flex items-center gap-1">
                        {activeTab === 'article' && "Tip: Highlight text to unlock AI commands."}
                    </span>
                    <div className="flex items-center gap-2">
                         {/* Toolbar */}
                         {activeTab === 'article' && !socialAssets && !isRepurposing && (
                            <button onClick={handleRepurpose} className="px-3 py-1.5 rounded text-xs font-medium flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white transition-colors">
                                <Share2 className="w-3 h-3" /> Repurpose
                            </button>
                         )}
                         {isRepurposing && <span className="text-xs text-indigo-400 animate-pulse flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin" /> Generating...</span>}
                         
                         <div className="relative">
                           <button onClick={() => setShowExportMenu(!showExportMenu)} className="text-slate-400 hover:text-white p-2 rounded hover:bg-slate-700 transition-colors" title="Export Content">
                             <Download className="w-4 h-4" />
                           </button>
                           {showExportMenu && (
                               <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 flex flex-col py-1 overflow-hidden">
                                   <button onClick={() => handleDownload('pdf')} className="text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                        <Printer className="w-4 h-4" /> PDF
                                   </button>
                                   <button onClick={() => handleDownload('doc')} className="text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                        <FileType className="w-4 h-4" /> Word (.doc)
                                   </button>
                                   <button onClick={() => handleDownload('html')} className="text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                        <Code className="w-4 h-4" /> HTML Code
                                   </button>
                                   <div className="border-t border-slate-700 my-1"></div>
                                   <button onClick={() => handleDownload('md')} className="text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                        <FileText className="w-4 h-4" /> Markdown
                                   </button>
                                   <button onClick={() => handleDownload('txt')} className="text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                                        <FileText className="w-4 h-4" /> Text File
                                   </button>
                               </div>
                           )}
                         </div>
                         <button onClick={copyToClipboard} className="text-slate-400 hover:text-white p-2 rounded hover:bg-slate-700 transition-colors" title="Copy to Clipboard">
                           {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                         </button>
                         {activeTab === 'article' && (
                            <button onClick={handlePublish} disabled={isPublishing} className={`px-4 py-1.5 rounded text-xs font-medium flex items-center gap-2 ${isPublishing ? 'bg-slate-700 text-slate-500' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}>
                                {isPublishing ? 'Publishing...' : 'Publish'} <Send className="w-3 h-3" />
                            </button>
                         )}
                    </div>
                </div>

                <div className="flex-1 p-8 overflow-y-auto bg-slate-800 custom-scrollbar relative">
                    {/* Views for different tabs */}
                    {activeTab === 'article' && (
                        <div className="max-w-3xl mx-auto">
                            <article className="prose prose-invert prose-blue max-w-none">
                                <div 
                                    ref={editorRef}
                                    className="whitespace-pre-wrap font-sans text-base text-slate-200 outline-none focus:bg-slate-900/30 p-8 rounded-xl min-h-[500px] border border-transparent focus:border-slate-700 transition-all" 
                                    contentEditable 
                                    onBlur={(e) => setGeneratedContent(e.currentTarget.innerText)} 
                                    suppressContentEditableWarning={true}
                                >
                                    {generatedContent}
                                </div>
                            </article>
                        </div>
                    )}
                    {activeTab === 'twitter' && socialAssets && (
                         <div className="space-y-6 max-w-lg mx-auto">
                            {socialAssets.twitterThread.map((tweet, i) => (
                                <div key={i} className="bg-slate-900 border border-slate-700 p-4 rounded-xl flex gap-3">
                                    <div className="w-10 h-10 rounded-full bg-slate-700 flex-shrink-0"></div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1"><span className="font-bold text-white text-sm">You</span><span className="text-slate-500 text-xs">@TrendEngine</span></div>
                                        <p className="text-slate-200 text-sm whitespace-pre-wrap">{tweet}</p>
                                    </div>
                                </div>
                            ))}
                         </div>
                    )}
                    {activeTab === 'linkedin' && socialAssets && (
                        <div className="bg-white text-black p-4 rounded-xl max-w-lg mx-auto border border-slate-300">
                             <div className="flex gap-3 mb-3"><div className="w-12 h-12 bg-slate-200 rounded-full"></div><div><div className="font-bold text-sm">You</div><div className="text-xs text-slate-500">CEO • 2h</div></div></div>
                             <p className="text-sm whitespace-pre-wrap leading-relaxed">{socialAssets.linkedinPost}</p>
                        </div>
                    )}
                    {activeTab === 'art' && (
                        <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
                            {/* Prompt Section */}
                            <div className="bg-purple-900/10 border border-purple-500/20 p-6 rounded-xl">
                                <h3 className="text-purple-400 font-bold mb-4 flex items-center gap-2">
                                    <Sparkles className="w-5 h-5" /> 
                                    AI Image Prompt Generator
                                </h3>
                                
                                <div className="mb-4">
                                    <textarea 
                                        value={imagePrompt}
                                        onChange={(e) => setImagePrompt(e.target.value)}
                                        placeholder="No prompt generated yet. Click 'Generate Prompt' to analyze the article and create one."
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-4 font-mono text-sm text-purple-200 focus:border-purple-500 outline-none h-32 resize-none"
                                    />
                                </div>
                                
                                <div className="flex gap-3">
                                    <button 
                                        onClick={handleGeneratePromptOnly}
                                        disabled={isGeneratingPrompt}
                                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                    >
                                        {isGeneratingPrompt ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                        {imagePrompt ? 'Regenerate Prompt' : 'Generate Prompt'}
                                    </button>
                                    
                                    <button 
                                        onClick={handleGenerateImageOnly}
                                        disabled={!imagePrompt || isGeneratingImage}
                                        className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ml-auto shadow-lg shadow-purple-900/20"
                                    >
                                        {isGeneratingImage ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                                        {isGeneratingImage ? 'Generating Image...' : 'Generate Image'}
                                    </button>
                                </div>
                            </div>

                            {/* Image Result */}
                            {generatedImage && (
                                <div className="bg-slate-900 p-2 rounded-xl border border-slate-700 shadow-2xl animate-in slide-in-from-bottom-4">
                                    <img src={generatedImage} alt="AI Generated" className="w-full h-auto rounded-lg" />
                                    <div className="flex justify-end p-2 gap-2">
                                        <a href={generatedImage} download={`generated-image-${Date.now()}.png`} className="text-xs flex items-center gap-1 text-slate-400 hover:text-white bg-slate-800 px-3 py-1 rounded">
                                            <Download className="w-3 h-3" /> Download
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {/* CSS for custom buttons in this component scope */}
                <style>{`
                    .toolbar-btn {
                        @apply px-2 py-1 text-[10px] font-medium text-slate-300 hover:text-white hover:bg-slate-700 rounded flex items-center gap-1 transition-colors whitespace-nowrap;
                    }
                    .toolbar-btn-sec {
                        @apply px-2 py-1 text-[10px] font-medium text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 rounded flex items-center gap-1 transition-colors whitespace-nowrap;
                    }
                `}</style>
             </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ContentStudio;