
export interface TrendItem {
  topic: string;
  volume: number; // 0-100 scale of interest
  category: string;
  reason: string;
}

export interface ContentDraft {
  id: string;
  title: string;
  topic: string;
  status: 'draft' | 'generated' | 'published';
  content: string;
  seoScore: number;
  keywords: string[];
  targetAudience: string;
}

export interface ServiceSuggestion {
  serviceName: string;
  description: string;
  relevanceScore: number; // 0-100
  linkedTrend: string;
  keywords: string[]; 
  // Advanced Business Metrics
  difficulty: 'Low' | 'Medium' | 'High';
  revenuePotential: 'Low' | 'Medium' | 'High';
  targetAudience: string;
  firstStep: string;
}

export interface ServiceSearchLog {
  id: string;
  timestamp: number;
  niche: string;
  region: string;
  results: ServiceSuggestion[];
}

export interface CompetitorGap {
  competitorName: string;
  weakness: string;
  missingTopics: string[];
  opportunityScore: number; // 0-100
  actionPlan: string;
}

export interface CalendarTask {
  id: string;
  title: string;
  status: 'idea' | 'drafting' | 'review' | 'published';
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  tag: string;
  description?: string;
}

export interface IntegrationStatus {
  wordpress: boolean;
  openRouter: boolean;
  gemini: boolean;
}

export interface PageBuilderContext {
  serviceName: string;
  description: string;
  targetAudience: string;
  uniqueSellingPoint: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  STUDIO = 'STUDIO',
  SERVICES = 'SERVICES',
  COMPETITOR = 'COMPETITOR',
  CALENDAR = 'CALENDAR',
  PAGE_BUILDER = 'PAGE_BUILDER',
  SETTINGS = 'SETTINGS',
  DOCS = 'DOCS'
}