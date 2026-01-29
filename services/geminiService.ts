import { GoogleGenAI, Type, Schema } from "@google/genai";
import { TrendItem, ServiceSuggestion, CompetitorGap, PageBuilderContext } from "../types";

// ==========================================
// CONFIGURATION & HELPERS
// ==========================================

const getGeminiClient = () => {
  let apiKey = '';
  const envKey = process.env.API_KEY;
  
  if (typeof window !== 'undefined') {
    const useSystemKey = localStorage.getItem('te_use_system_key') !== 'false';
    const savedKeys = localStorage.getItem('te_gemini_keys');
    let customKey = '';
    if (savedKeys) {
      try {
        const parsed = JSON.parse(savedKeys);
        if (Array.isArray(parsed) && parsed.length > 0) {
            const firstValid = parsed.find((k: string) => k && k.length > 10);
            if (firstValid) customKey = firstValid;
        }
      } catch (e) { console.warn("Could not parse saved API keys"); }
    }
    if (customKey) apiKey = customKey;
    else if (useSystemKey && envKey) apiKey = envKey;
  } else {
      apiKey = envKey || '';
  }
  return apiKey ? new GoogleGenAI({ apiKey }) : null;
};

const getOpenRouterConfig = () => {
    if (typeof window === 'undefined') return { key: '', model: '' };
    
    let key = '';
    let model = 'meta-llama/llama-3-8b-instruct:free'; // Default fallback

    try {
        const savedKeys = localStorage.getItem('te_universal_keys');
        if (savedKeys) {
            const parsed = JSON.parse(savedKeys);
            if (Array.isArray(parsed) && parsed[0]) key = parsed[0];
        }
    } catch (e) { console.error("Error reading OpenRouter config"); }

    return { key, model };
};

// HELPER: Determine which engine to use based on preference key
const getActiveEngine = (prefKey: string) => {
    const pref = localStorage.getItem(prefKey) || 'google/gemini-pro-1.5';
    
    // If it's a specific OpenRouter model (not default gemini)
    if (pref !== 'google/gemini-pro-1.5' && pref !== 'auto') {
        return { type: 'openrouter', model: pref };
    }
    return { type: 'gemini', model: 'gemini-3-pro-preview' };
};

// OPENROUTER FETCH WRAPPER
const callOpenRouter = async (messages: any[], jsonMode = false, specificModel?: string) => {
    const { key, model: defaultModel } = getOpenRouterConfig();
    if (!key) throw new Error("No OpenRouter Key Available");

    const targetModel = specificModel || defaultModel;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${key}`,
            "HTTP-Referer": window.location.href,
            "X-Title": "TrendEngine",
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: targetModel,
            messages: messages,
            response_format: jsonMode ? { type: "json_object" } : undefined
        })
    });

    if (!response.ok) {
        throw new Error(`OpenRouter Error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
};

// ==========================================
// SCHEMAS
// ==========================================

const TREND_SCHEMA: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      topic: { type: Type.STRING },
      volume: { type: Type.NUMBER, description: "Traffic Potential 0-100" },
      category: { type: Type.STRING, description: "One of: Technology, Business, Entertainment, Health, Science, Sports, World" },
      reason: { type: Type.STRING, description: "Why is this driving traffic right now?" }
    },
    required: ["topic", "volume", "category", "reason"]
  }
};

const SERVICE_SCHEMA: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      serviceName: { type: Type.STRING },
      description: { type: Type.STRING },
      relevanceScore: { type: Type.NUMBER },
      linkedTrend: { type: Type.STRING },
      keywords: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: "List of 5-7 high-volume long-tail SEO keywords related to this service." 
      },
      difficulty: { type: Type.STRING, enum: ["Low", "Medium", "High"], description: "Technical/Operational difficulty to launch." },
      revenuePotential: { type: Type.STRING, enum: ["Low", "Medium", "High"], description: "Profitability potential." },
      targetAudience: { type: Type.STRING, description: "Specific buyer persona (e.g. 'Enterprise CTOs' or 'New Moms')." },
      firstStep: { type: Type.STRING, description: "The single most important first step to launch this service." }
    },
    required: ["serviceName", "description", "relevanceScore", "linkedTrend", "keywords", "difficulty", "revenuePotential", "targetAudience", "firstStep"]
  }
};

const GAP_SCHEMA: Schema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            competitorName: { type: Type.STRING },
            weakness: { type: Type.STRING, description: "What are they doing poorly?" },
            missingTopics: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Topics they missed." },
            opportunityScore: { type: Type.NUMBER },
            actionPlan: { type: Type.STRING, description: "How we beat them." }
        },
        required: ["competitorName", "weakness", "missingTopics", "opportunityScore", "actionPlan"]
    }
};

const SOCIAL_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
      twitterThread: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "A viral array of 5-7 tweets summarizing the article. First tweet must have a hook."
      },
      linkedinPost: {
        type: Type.STRING,
        description: "A professional, thought-leadership style post (approx 200 words) with line breaks and hashtags."
      },
      imagePrompt: {
        type: Type.STRING,
        description: "A highly detailed text-to-image prompt for Midjourney/DALL-E to generate a featured image for this article. Describe style, lighting, and subjects."
      }
    },
    required: ["twitterThread", "linkedinPost", "imagePrompt"]
};

const OUTLINE_SCHEMA: Schema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            heading: { type: Type.STRING },
            points: { type: Type.ARRAY, items: { type: Type.STRING } },
            instruction: { type: Type.STRING, description: "Specific instruction for the writer for this section." }
        },
        required: ["heading", "points"]
    }
};

// Helper to clean Markdown fences from JSON response
const cleanJson = (text: string) => {
  if (!text) return "[]";
  return text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
};

const cleanCodeBlock = (text: string) => {
  if (!text) return "";
  return text.replace(/```html\s*/g, '').replace(/```\s*/g, '').trim();
}

// ==========================================
// EXPORTED FUNCTIONS
// ==========================================

export const fetchRealTimeTrends = async (niche: string = "General", region: string = "Global"): Promise<{trends: TrendItem[], source: string}> => {
  const engine = getActiveEngine('te_model_radar');
  const prompt = `Identify 12 highly specific, real-time trending topics that are driving massive search traffic right now.
      
  ${niche && niche !== 'General' ? `Focus STRICTLY on trends related to the "${niche}" industry/niche.` : "Ensure high diversity across categories."}
  ${region && region !== 'Global' ? `Focus on trends specifically relevant to ${region}.` : "Focus on global trends."}
  
  Categorize them strictly into these Google News-style sections: 
  - Technology
  - Business & Finance
  - Entertainment
  - Health & Science
  - Sports
  - World News

  Focus on specific events, viral discussions, or breaking news. Return JSON only.`;

  // 1. Try Gemini
  if (engine.type === 'gemini') {
      const gemini = getGeminiClient();
      if (gemini) {
          try {
            const response = await gemini.models.generateContent({
                model: "gemini-3-pro-preview", 
                contents: prompt,
                config: {
                    tools: [{ googleSearch: {} }], 
                    responseMimeType: "application/json",
                    responseSchema: TREND_SCHEMA,
                },
            });
            const text = response.text;
            if (text) return { trends: JSON.parse(cleanJson(text)), source: 'Google Gemini (Official)' };
          } catch (e) {
            console.error("Gemini Trend Fetch Failed:", e);
          }
      }
  }

  // 2. Try OpenRouter (Specific or Fallback)
  try {
      const orResponse = await callOpenRouter([
          { role: "system", content: "You are a trend analyst engine. Output strictly valid JSON." },
          { role: "user", content: prompt + " Output JSON format: [{topic, volume, category, reason}]" }
      ], true, engine.type === 'openrouter' ? engine.model : undefined);
      
      const providerName = engine.type === 'openrouter' ? engine.model : "OpenRouter Auto";
      return { trends: JSON.parse(cleanJson(orResponse)), source: providerName };

  } catch (e) {
      console.error("OpenRouter Trend Fetch Failed:", e);
  }

  // 3. Static Fallback
  return { 
    trends: [
        { topic: "System Offline: Demo Data", volume: 100, category: "Technology", reason: "API Keys missing or exhausted." },
        { topic: "Global Interest Rate Cuts", volume: 92, category: "Business & Finance", reason: "Central banks announcing synchronized rate reductions." },
        { topic: "New Marvel Movie Trailer", volume: 88, category: "Entertainment", reason: "Viral trailer dropped 2 hours ago causing massive social engagement." },
        { topic: "CRISPR Gene Therapy Approval", volume: 85, category: "Health & Science", reason: "FDA approves landmark treatment for sickle cell." },
        { topic: "Champions League Final", volume: 95, category: "Sports", reason: "Match occurring tonight, high search volume for lineups." },
        { topic: "OpenAI 'Operator' Agent", volume: 91, category: "Technology", reason: "Leak regarding new autonomous agent capabilities." }
    ], 
    source: 'Demo Data (Offline)' 
  };
};

export interface OutlineSection {
    heading: string;
    points: string[];
    instruction?: string;
}

export const generateAdvancedOutline = async (
    topic: string, 
    keywords: string, 
    tone: string, 
    audience: string,
    language: string
): Promise<OutlineSection[]> => {
  const engine = getActiveEngine('te_model_studio');
  const prompt = `Create a strategic content outline for: "${topic}".
      
  Context:
  Target Audience: ${audience}
  Language: ${language}
  Keywords: ${keywords}
  Tone: ${tone}

  Output: A JSON Array of sections. Each section has a 'heading', an array of 'points' to cover, and a specific 'instruction' for the writer (e.g. "Include a stat about X").
  Ensure logical flow: Hook -> Body -> Solution -> Conclusion -> FAQ.`;

  // Try Gemini
  if (engine.type === 'gemini') {
      const gemini = getGeminiClient();
      if (gemini) {
          try {
              const response = await gemini.models.generateContent({
                  model: "gemini-3-flash-preview",
                  contents: prompt,
                  config: { responseMimeType: "application/json", responseSchema: OUTLINE_SCHEMA }
              });
              if(response.text) return JSON.parse(cleanJson(response.text));
          } catch(e) { console.error("Gemini Outline Error", e); }
      }
  }

  // Try OpenRouter
  try {
      const res = await callOpenRouter([
          { role: "system", content: "You are an SEO Strategist. Return JSON." },
          { role: "user", content: prompt + " Output JSON Array: [{heading, points: [], instruction}]"}
      ], true, engine.type === 'openrouter' ? engine.model : undefined);
      return JSON.parse(cleanJson(res));
  } catch (e) {
      return [{ heading: "Error Generating Outline", points: ["Check API Key"], instruction: "System Failure" }];
  }
};

// Legacy support wrapper
export const generateOutline = async (topic: string, keywords: string, tone: string): Promise<string> => {
    const sections = await generateAdvancedOutline(topic, keywords, tone, "General Audience", "English");
    return sections.map(s => `# ${s.heading}\n${s.points.map(p => `- ${p}`).join('\n')}`).join('\n\n');
};

export const generateContentFromAdvancedOutline = async (
    topic: string, 
    sections: OutlineSection[], 
    tone: string, 
    length: string,
    language: string,
    cta: string
): Promise<string> => {
    const engine = getActiveEngine('te_model_studio');
    let lengthInstruction = "approx. 1000 words total";
    if (length === "Short") lengthInstruction = "approx. 500 words, concise";
    if (length === "Long") lengthInstruction = "approx. 2000 words, comprehensive deep-dive";

    const outlineStr = sections.map(s => `
    SECTION: ${s.heading}
    POINTS: ${s.points.join('; ')}
    INSTRUCTION: ${s.instruction || 'Cover this thoroughly.'}
    `).join('\n---\n');

    const prompt = `Write a complete blog post in ${language}.
    Topic: ${topic}
    Tone: ${tone}
    Target Length: ${lengthInstruction}
    Call to Action to include: "${cta}"

    Follow this structure EXACTLY:
    ${outlineStr}

    Guidelines:
    - Use Markdown (H1, H2, H3, Bold).
    - No filler intros like "In this digital age...".
    - Write smoothly between sections.
    - Add the CTA naturally at the end.`;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({
                    model: "gemini-3-flash-preview",
                    contents: prompt,
                });
                return response.text || "Failed to generate content.";
            } catch (e) { console.error("Gemini Content Gen Error", e); }
        }
    }

    try {
        return await callOpenRouter([{ role: "user", content: prompt }], false, engine.type === 'openrouter' ? engine.model : undefined);
    } catch (e) {
        return "Error generating content. Please check API quota or Settings.";
    }
};

// Legacy wrapper
export const generateContentFromOutline = async (topic: string, outline: string, tone: string, length: string): Promise<string> => {
   // This is strictly a fallback if called from old code, though we should update the caller.
   return ""; 
};

export const refineContent = async (text: string, instruction: string, context: string): Promise<string> => {
    const engine = getActiveEngine('te_model_studio');
    const prompt = `You are a professional editor.
    Context of article: ${context}
    
    Selected Text to Modify:
    "${text}"

    Instruction: ${instruction}

    Return ONLY the rewritten text. Do not add quotes or conversational filler.`;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({
                    model: "gemini-3-flash-preview",
                    contents: prompt,
                });
                return response.text || text;
            } catch (e) { console.error("Gemini Refine Error", e); }
        }
    }
    
    try {
        return await callOpenRouter([{ role: "user", content: prompt }], false, engine.type === 'openrouter' ? engine.model : undefined);
    } catch (e) { return text; }
}

export const generateImagePrompt = async (articleContent: string): Promise<string> => {
    const engine = getActiveEngine('te_model_studio');
    const prompt = `Analyze the following article and create a highly detailed, creative Text-to-Image prompt for a featured image.
    Article Topic/Excerpt: ${articleContent.substring(0, 3000)}...
    Instructions: Describe subject, lighting, style, mood. Keep under 50 words. Return ONLY prompt text.`;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({ model: "gemini-3-flash-preview", contents: prompt });
                return response.text?.trim() || "";
            } catch (e) { console.error("Gemini Prompt Gen Error", e); }
        }
    }

    try {
        return await callOpenRouter([{ role: "user", content: prompt }], false, engine.type === 'openrouter' ? engine.model : undefined);
    } catch (e) { return ""; }
};

export const generateImage = async (prompt: string): Promise<string | null> => {
    // Image gen always tries Gemini first as standard OpenRouter chat endpoint doesn't support image gen in this format easily
    const gemini = getGeminiClient();
    if (gemini) {
        try {
            const response = await gemini.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [{ text: prompt }] },
            });
            if (response.candidates?.[0]?.content?.parts) {
                for (const part of response.candidates[0].content.parts) {
                    if (part.inlineData) {
                        return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                    }
                }
            }
        } catch (error) { console.error("Image generation error", error); }
    }
    return null;
};

export const generateSocialAssets = async (articleContent: string): Promise<{twitterThread: string[], linkedinPost: string, imagePrompt: string}> => {
    const engine = getActiveEngine('te_model_studio');
    const prompt = `Analyze the following article and create social media distribution assets.
            
    Article: ${articleContent.substring(0, 10000)}... (truncated)

    Task:
    1. Write a viral Twitter Thread (5-7 tweets).
    2. Write a professional LinkedIn post.
    3. Write a Text-to-Image prompt for a featured image.
    
    Return JSON.`;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({
                    model: "gemini-3-flash-preview",
                    contents: prompt,
                    config: { responseMimeType: "application/json", responseSchema: SOCIAL_SCHEMA }
                });
                const text = response.text;
                if (text) return JSON.parse(cleanJson(text));
            } catch (e) { console.error("Gemini Social Gen Error", e); }
        }
    }

    try {
        const json = await callOpenRouter([
            { role: "system", content: "You are a social media expert. Return strictly valid JSON." },
            { role: "user", content: prompt + " Output format: {twitterThread: [], linkedinPost: string, imagePrompt: string}" }
        ], true, engine.type === 'openrouter' ? engine.model : undefined);
        return JSON.parse(cleanJson(json));
    } catch (e) {
        return { twitterThread: ["Error"], linkedinPost: "Error", imagePrompt: "Error" };
    }
};

export const generateServiceSuggestions = async (trends: TrendItem[], niche: string = "General Business", region: string = "Global"): Promise<ServiceSuggestion[]> => {
  const engine = getActiveEngine('te_model_services');
  const trendNames = trends.map(t => t.topic).join(", ");
  const prompt = `Context: A business operating in the "${niche}" industry. Target Region: ${region}. Provided Global Trends: [${trendNames}]
      Goal: Identify 6 high-value services, products, or content angles this business could launch.
      Instructions: Analyze trends. Suggest 6 specific services. Include keywords, difficulty, revenue, target audience, first step.
      Output strictly in JSON format matching the schema.`;

  if (engine.type === 'gemini') {
      const gemini = getGeminiClient();
      if (gemini) {
          try {
            const response = await gemini.models.generateContent({
                model: "gemini-3-pro-preview", 
                contents: prompt,
                config: {
                    tools: [{ googleSearch: {} }], 
                    responseMimeType: "application/json",
                    responseSchema: SERVICE_SCHEMA
                }
            });
            const text = response.text;
            if (text) return JSON.parse(cleanJson(text));
          } catch (e) { console.error("Gemini Service Gen Error", e); }
      }
  }

  try {
      const json = await callOpenRouter([
          { role: "system", content: "You are a business strategist. Return strictly valid JSON." },
          { role: "user", content: prompt + " Output format: Array of {serviceName, description, relevanceScore, linkedTrend, keywords, difficulty, revenuePotential, targetAudience, firstStep}" }
      ], true, engine.type === 'openrouter' ? engine.model : undefined);
      return JSON.parse(cleanJson(json));
  } catch (e) {
      console.error("OpenRouter Service Gen Error", e);
      return [];
  }
};

export const analyzeCompetitorGap = async (topic: string): Promise<CompetitorGap[]> => {
    const engine = getActiveEngine('te_model_radar'); // Reuse Radar model for analysis
    const prompt = `Analyze the top competitors ranking for the topic: "${topic}".
    Identify 3 major gaps in their content strategy that we can exploit.
    For each competitor gap, provide:
    1. Weakness: What are they missing? (Depth, Data, UX, freshness?)
    2. Missing Topics: Specific sub-topics they failed to cover.
    3. Opportunity Score: 0-100.
    4. Action Plan: How we win.
    
    Output strictly in JSON.`;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({
                    model: "gemini-3-pro-preview",
                    contents: prompt,
                    config: {
                        tools: [{ googleSearch: {} }],
                        responseMimeType: "application/json",
                        responseSchema: GAP_SCHEMA
                    }
                });
                const text = response.text;
                if (text) return JSON.parse(cleanJson(text));
            } catch (e) { console.error("Competitor Analysis Error", e); }
        }
    }

    try {
        const json = await callOpenRouter([
            { role: "system", content: "You are an SEO strategist. Return strictly valid JSON." },
            { role: "user", content: prompt + " Output format: Array of {competitorName, weakness, missingTopics, opportunityScore, actionPlan}" }
        ], true, engine.type === 'openrouter' ? engine.model : undefined);
        return JSON.parse(cleanJson(json));
    } catch (e) {
        console.error("OpenRouter Competitor Error", e);
        return [];
    }
};

export interface PageGenerationConfig {
    theme: string;
    designStyle: string;
    accentColor: string;
    heroLayout: 'split' | 'center' | 'minimal' | 'cover';
    fontStyle: 'sans' | 'serif' | 'mono';
    customInstruction?: string;
    ctas: { text: string; url: string }[];
    sections: {
        nav: boolean;
        footer: boolean;
        testimonials: boolean;
        faq: boolean;
        contact: boolean;
        pricing: boolean;
    }
}

export const generateLandingPageCode = async (
    context: PageBuilderContext,
    siteName: string,
    siteUrl: string,
    config?: PageGenerationConfig
): Promise<string> => {
    const engine = getActiveEngine('te_model_studio');
    
    // Default config if not provided
    const theme = config?.theme || 'modern_blue';
    const style = config?.designStyle || 'clean';
    const accent = config?.accentColor || '#4f46e5';
    const heroLayout = config?.heroLayout || 'split';
    const font = config?.fontStyle || 'sans';
    const sections = config?.sections || { nav: true, footer: true, testimonials: true, faq: true, contact: true, pricing: false };
    const instructions = config?.customInstruction || "";
    
    // Format CTAs for prompt
    const ctas = config?.ctas && config.ctas.length > 0 
        ? config.ctas.map(c => `Button: "${c.text}" linking to "${c.url}"`).join(", ")
        : `Button: "Get Started" linking to "${siteUrl}"`;

    const prompt = `Create a high-converting, single-file HTML Landing Page for a service named "${context.serviceName}".
    
    Context:
    - Service Description: ${context.description}
    - Target Audience: ${context.targetAudience}
    - Unique Selling Point: ${context.uniqueSellingPoint}
    
    Configuration:
    - Website Name: ${siteName}
    - Primary Calls to Action: ${ctas}
    
    Design System (STRICTLY FOLLOW THIS):
    - Color Theme: ${theme.replace('_', ' ').toUpperCase()}
    - Accent Color Hex: ${accent} (Use this for primary buttons/links via Tailwind arbitrary values e.g., bg-[${accent}])
    - Design Style: ${style.toUpperCase()}
    - Typography: ${font.toUpperCase()} (Import appropriate Google Font e.g., Inter, Playfair Display, or Roboto Mono)
    
    Structure Requirements:
    - Navigation Bar/Header: ${sections.nav ? 'INCLUDE (Sticky)' : 'OMIT'}
    - Hero Section: INCLUDE. Layout Style: ${heroLayout.toUpperCase()}.
    - Features/Benefits: INCLUDE
    - Pricing Section: ${sections.pricing ? 'INCLUDE (3 tiers)' : 'OMIT'}
    - Testimonials/Social Proof: ${sections.testimonials ? 'INCLUDE (Use placeholder avatars)' : 'OMIT'}
    - FAQ Section: ${sections.faq ? 'INCLUDE (Accordion style)' : 'OMIT'}
    - Contact/Lead Form: ${sections.contact ? 'INCLUDE' : 'OMIT'}
    - Footer: ${sections.footer ? 'INCLUDE' : 'OMIT'}
    
    Custom Instructions: ${instructions}
    
    Technical Requirements:
    1. Use HTML5 and Tailwind CSS (via CDN: <script src="https://cdn.tailwindcss.com"></script>).
    2. Add custom font via Google Fonts.
    3. Ensure fully responsive mobile-first design.
    4. Write clean, indented code.
    5. Return ONLY the raw HTML code string. No markdown fences.

    IMPORTANT: You MUST wrap each major section in HTML comments for parsing. Use EXACTLY this format:
    <!-- SECTION: HEADER --> ...html... <!-- END SECTION: HEADER -->
    <!-- SECTION: HERO --> ...html... <!-- END SECTION: HERO -->
    <!-- SECTION: FEATURES --> ...html... <!-- END SECTION: FEATURES -->
    <!-- SECTION: PRICING --> ...html... <!-- END SECTION: PRICING -->
    <!-- SECTION: TESTIMONIALS --> ...html... <!-- END SECTION: TESTIMONIALS -->
    <!-- SECTION: FAQ --> ...html... <!-- END SECTION: FAQ -->
    <!-- SECTION: CONTACT --> ...html... <!-- END SECTION: CONTACT -->
    <!-- SECTION: FOOTER --> ...html... <!-- END SECTION: FOOTER -->
    `;

    if (engine.type === 'gemini') {
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const response = await gemini.models.generateContent({
                    model: "gemini-3-flash-preview", // Flash is faster for code generation of this size
                    contents: prompt
                });
                return cleanCodeBlock(response.text || "");
            } catch (e) { console.error("Landing Page Gen Error", e); }
        }
    }

    try {
        return await callOpenRouter([
            { role: "system", content: "You are an expert web developer. Output only raw HTML code with requested comment tags." },
            { role: "user", content: prompt }
        ], false, engine.type === 'openrouter' ? engine.model : undefined);
    } catch (e) {
        return "<!-- Error generating code. Check API settings. -->";
    }
};