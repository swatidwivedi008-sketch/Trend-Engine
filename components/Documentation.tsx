import React from 'react';
import { Key, Server, Search, PenTool, Zap, ExternalLink, ShieldCheck, Settings, LayoutDashboard, Globe } from 'lucide-react';

const Documentation: React.FC = () => {
  return (
    <div className="p-8 max-w-5xl pb-24 mx-auto animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="mb-10 border-b border-slate-700 pb-8">
        <h1 className="text-4xl font-bold text-white mb-4">TrendEngine User Guide</h1>
        <p className="text-lg text-slate-400 max-w-3xl">
          Welcome to TrendEngine. This platform uses autonomous AI to find real-time trends, generate SEO-optimized content, and discover new business service opportunities. 
          This guide covers setup, API configuration, and advanced usage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Quick Navigation */}
        <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 sticky top-8">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-400" /> Quick Links
                </h3>
                <nav className="space-y-3">
                    <a href="#getting-started" className="block text-sm text-slate-400 hover:text-blue-400 transition-colors">1. Getting Started (API Keys)</a>
                    <a href="#trend-radar" className="block text-sm text-slate-400 hover:text-blue-400 transition-colors">2. Using Trend Radar</a>
                    <a href="#content-studio" className="block text-sm text-slate-400 hover:text-blue-400 transition-colors">3. Content Studio Workflow</a>
                    <a href="#service-matcher" className="block text-sm text-slate-400 hover:text-blue-400 transition-colors">4. Service Matcher</a>
                    <a href="#troubleshooting" className="block text-sm text-slate-400 hover:text-blue-400 transition-colors">5. Troubleshooting</a>
                </nav>

                <div className="mt-8 pt-6 border-t border-slate-700">
                    <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">External Resources</h4>
                    <a 
                        href="https://aistudio.google.com/app/apikey" 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-emerald-400 hover:underline mb-2"
                    >
                        Get Google Gemini Key <ExternalLink className="w-3 h-3" />
                    </a>
                    <a 
                        href="https://openrouter.ai/keys" 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-purple-400 hover:underline"
                    >
                        Get OpenRouter Key <ExternalLink className="w-3 h-3" />
                    </a>
                </div>
            </div>
        </div>

        {/* Right Column: Content */}
        <div className="lg:col-span-2 space-y-12">

            {/* Section 1: API Keys */}
            <section id="getting-started" className="scroll-mt-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-blue-500/10 rounded-lg">
                        <Key className="w-6 h-6 text-blue-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">1. Getting Started: The "Fuel"</h2>
                </div>
                <div className="prose prose-invert max-w-none text-slate-300">
                    <p>
                        TrendEngine requires an "Engine" to run. This engine is an API Key from Google (Gemini) or OpenRouter. Without this, the app cannot generate ideas or text.
                    </p>
                    
                    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mt-4">
                        <h3 className="text-lg font-bold text-white mb-3">Step 1: Get a Free Gemini API Key</h3>
                        <ol className="list-decimal list-inside space-y-2 text-sm">
                            <li>Go to <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-blue-400 underline">Google AI Studio</a>.</li>
                            <li>Sign in with your Google Account.</li>
                            <li>Click <strong>"Create API Key"</strong>.</li>
                            <li>Copy the key string (it starts with <code>AIza...</code>).</li>
                        </ol>
                    </div>

                    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mt-4">
                        <h3 className="text-lg font-bold text-white mb-3">Step 2: Add it to TrendEngine</h3>
                        <ol className="list-decimal list-inside space-y-2 text-sm">
                            <li>Click <strong>"Integrations"</strong> (Settings icon) in the sidebar.</li>
                            <li>Look for the <strong>"Google Gemini Fleet"</strong> section.</li>
                            <li>Paste your key into <strong>Slot 1</strong>.</li>
                            <li>Click <strong>"Save"</strong>. You should see a green "Verified" checkmark.</li>
                        </ol>
                    </div>

                    <div className="bg-emerald-900/20 border border-emerald-500/30 p-4 rounded-lg mt-4 flex gap-3">
                        <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                        <p className="text-sm text-emerald-200">
                            <strong>Privacy Note:</strong> Your API keys are saved locally in your browser's storage. They are never sent to our servers, only directly to Google's API to generate your content.
                        </p>
                    </div>
                </div>
            </section>

            {/* Section 2: Trend Radar */}
            <section id="trend-radar" className="scroll-mt-8 border-t border-slate-800 pt-10">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-orange-500/10 rounded-lg">
                        <LayoutDashboard className="w-6 h-6 text-orange-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">2. Using Trend Radar</h2>
                </div>
                <div className="space-y-4 text-slate-300">
                    <p>
                        The Radar is your research assistant. It scans the web (via the AI) to find what is viral <em>right now</em>.
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-2">
                        <li><strong>Target Niche:</strong> Be specific. Instead of "Tech", try "SaaS Marketing" or "React Development".</li>
                        <li><strong>Region Source:</strong> Select "Global" for broad news or a specific country for localized trends.</li>
                        <li><strong>Initialize Scan:</strong> Clicking this sends a live query to fetch real-time data. It typically takes 3-5 seconds.</li>
                    </ul>
                    <p className="text-sm bg-slate-800 p-3 rounded border border-slate-700">
                        <strong>Tip:</strong> Click the <span className="text-blue-400 font-bold">"Architect Content"</span> button on any trend card to instantly jump to the Content Studio with that topic pre-loaded.
                    </p>
                </div>
            </section>

            {/* Section 3: Content Studio */}
            <section id="content-studio" className="scroll-mt-8 border-t border-slate-800 pt-10">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-blue-500/10 rounded-lg">
                        <PenTool className="w-6 h-6 text-blue-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">3. Content Studio Workflow</h2>
                </div>
                <div className="text-slate-300 space-y-4">
                    <p>The Studio uses a 3-step professional workflow to ensure high quality.</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                        <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                            <span className="text-xs font-bold text-blue-400 uppercase">Step 1</span>
                            <h4 className="font-bold text-white mb-2">Strategy</h4>
                            <p className="text-xs text-slate-400">Define tone, length, and SEO keywords. The AI uses this to structure the logic of the piece.</p>
                        </div>
                        <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                            <span className="text-xs font-bold text-blue-400 uppercase">Step 2</span>
                            <h4 className="font-bold text-white mb-2">Outline</h4>
                            <p className="text-xs text-slate-400">The AI proposes a skeleton (H1, H2s). You can edit this manually before the full article is written.</p>
                        </div>
                        <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                            <span className="text-xs font-bold text-blue-400 uppercase">Step 3</span>
                            <h4 className="font-bold text-white mb-2">Editor</h4>
                            <p className="text-xs text-slate-400">The final draft is generated. Here you can run SEO checks, repurpose into Tweets, or export to PDF.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 4: Service Matcher */}
            <section id="service-matcher" className="scroll-mt-8 border-t border-slate-800 pt-10">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-yellow-500/10 rounded-lg">
                        <Zap className="w-6 h-6 text-yellow-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">4. Service Matcher</h2>
                </div>
                <div className="text-slate-300">
                    <p className="mb-4">
                        This is a business intelligence tool. It takes the trends found in the Radar and asks: <em className="text-white">"How can a business make money from this?"</em>
                    </p>
                    <p className="mb-4">
                        Use this to find:
                    </p>
                    <ul className="list-disc list-inside space-y-1 mb-6 text-slate-400">
                        <li>New product launch ideas.</li>
                        <li>Consulting angles.</li>
                        <li>Lead magnet topics.</li>
                    </ul>
                    <p className="text-sm bg-slate-800 p-3 rounded border border-slate-700">
                        <strong>Pro Tip:</strong> Use the "Export" button in the top right to download a comprehensive PDF report of these business ideas to share with clients or your team.
                    </p>
                </div>
            </section>

            {/* Section 5: Troubleshooting */}
            <section id="troubleshooting" className="scroll-mt-8 border-t border-slate-800 pt-10">
                 <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-red-500/10 rounded-lg">
                        <Settings className="w-6 h-6 text-red-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">5. Troubleshooting</h2>
                </div>
                <div className="space-y-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                        <h4 className="font-bold text-white">"System Offline" or API Errors</h4>
                        <p className="text-sm text-slate-400 mt-1">
                            This usually means the API key is missing or invalid. Go to <strong>Integrations</strong> and ensure a Custom Key is saved in Slot 1. If using the Free Tier of Gemini, you may have hit a rate limit—wait 60 seconds and try again.
                        </p>
                    </div>
                    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                        <h4 className="font-bold text-white">Content generation stops halfway</h4>
                        <p className="text-sm text-slate-400 mt-1">
                            Try setting the "Length" setting in Content Studio to "Short" or "Medium". "Long" articles sometimes timeout on slower connections or free API tiers.
                        </p>
                    </div>
                    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                        <h4 className="font-bold text-white">WordPress Publish not working</h4>
                        <p className="text-sm text-slate-400 mt-1">
                            Currently, this feature is a simulation. In a real production environment, you would need to install a CORS plugin on your WordPress site to allow external connections from this dashboard.
                        </p>
                    </div>
                </div>
            </section>

        </div>
      </div>
    </div>
  );
};

export default Documentation;