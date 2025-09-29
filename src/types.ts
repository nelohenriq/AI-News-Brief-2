// Re-export all types from the original location for backward compatibility
export * from '../types';

// Enhanced types for advanced features
export interface EnhancedNewsArticle {
  source: string;
  headline: string;
  content: string;
  url?: string;
  publishedAt?: string;
  author?: string;
  imageUrl?: string;
  credibilityScore?: number;
  bias?: 'left' | 'center' | 'right' | 'unknown';
}

export interface EnhancedNewsCluster {
  id: string;
  topic: string;
  articles: EnhancedNewsArticle[];
  clusterScore?: number;
  trendingScore?: number;
  geographicFocus?: string[];
  entities?: string[];
  relatedClusters?: string[];
}

export interface EnhancedSummary {
  id: string;
  generatedAt: string;
  topicId: string;
  title: string;
  summary: string;
  tags: string[];
  keyPoints: string[];
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  sourceCount: number;
  // Enhanced fields
  confidence?: number;
  readabilityScore?: number;
  factCheckStatus?: 'verified' | 'questionable' | 'debunked' | 'unknown';
  relatedSummaries?: string[];
  audioUrl?: string;
  translation?: { [language: string]: string };
  userEngagement?: {
    views: number;
    likes: number;
    shares: number;
    comments: number;
    readTime: number;
  };
}

export interface UserProfile {
  id: string;
  name?: string;
  email?: string;
  avatar?: string;
  preferences: UserPreferences;
  readingHistory: ReadingSession[];
  achievements: Achievement[];
  subscription?: Subscription;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  readingSpeed: 'slow' | 'medium' | 'fast';
  notificationSettings: NotificationSettings;
  privacySettings: PrivacySettings;
  contentFilters: ContentFilters;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
  topics: string[];
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private';
  dataCollection: boolean;
  analyticsOptOut: boolean;
  shareReadingHistory: boolean;
}

export interface ContentFilters {
  blockedSources: string[];
  preferredSources: string[];
  blockedTopics: string[];
  preferredTopics: string[];
  sentimentFilter?: 'Positive' | 'Negative' | 'Neutral';
  contentRating: 'all' | 'mature' | 'family-friendly';
}

export interface ReadingSession {
  id: string;
  startTime: string;
  endTime?: string;
  articlesRead: string[];
  totalTimeSpent: number;
  topicsExplored: string[];
  engagementScore: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string;
  category: 'reading' | 'exploration' | 'social' | 'consistency';
}

export interface Subscription {
  type: 'free' | 'premium' | 'enterprise';
  features: string[];
  expiresAt?: string;
}

export interface SearchQuery {
  query: string;
  filters?: SearchFilters;
  sortBy?: 'relevance' | 'date' | 'popularity' | 'sentiment';
  limit?: number;
  offset?: number;
}

export interface SearchFilters {
  dateRange?: { start: string; end: string };
  sources?: string[];
  topics?: string[];
  sentiment?: 'Positive' | 'Negative' | 'Neutral';
  language?: string;
  location?: string;
}

export interface SearchResult {
  summary: EnhancedSummary;
  relevanceScore: number;
  matchedFields: string[];
  highlights: { field: string; snippet: string }[];
}

export interface AnalyticsData {
  dailyReadingTime: { date: string; minutes: number }[];
  topicDistribution: { topic: string; count: number; percentage: number }[];
  sourceDiversity: { source: string; count: number; percentage: number }[];
  sentimentTrends: { date: string; positive: number; negative: number; neutral: number }[];
  readingStreak: { current: number; longest: number; lastReadDate: string };
  engagementMetrics: {
    averageReadTime: number;
    completionRate: number;
    shareRate: number;
    commentRate: number;
  };
}

export interface SocialFeature {
  comments: Comment[];
  likes: Like[];
  shares: Share[];
  bookmarks: Bookmark[];
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: string;
  likes: number;
  replies?: Comment[];
  parentId?: string;
}

export interface Like {
  id: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface Share {
  id: string;
  userId: string;
  platform: string;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  collectionId?: string;
  createdAt: string;
  tags?: string[];
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  articleCount: number;
  tags: string[];
}

export interface RealTimeUpdate {
  type: 'new_summary' | 'updated_summary' | 'new_cluster' | 'trending_topic';
  data: any;
  timestamp: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export interface TrendingTopic {
  id: string;
  name: string;
  description: string;
  articleCount: number;
  trendingScore: number;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  geographicFocus?: string[];
  relatedTopics: string[];
  peakTime: string;
  duration: number; // in hours
}

export interface GeographicData {
  country: string;
  region?: string;
  city?: string;
  coordinates?: { lat: number; lng: number };
  newsCount: number;
  trendingTopics: string[];
  sentiment: 'Positive' | 'Negative' | 'Neutral';
}

export interface NetworkNode {
  id: string;
  type: 'topic' | 'source' | 'entity' | 'location';
  label: string;
  size: number;
  color?: string;
  x?: number;
  y?: number;
}

export interface NetworkEdge {
  source: string;
  target: string;
  weight: number;
  type: 'related' | 'similar' | 'contradicts' | 'supports';
}

export interface VisualizationData {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  clusters: { id: string; nodes: string[]; color: string }[];
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
}

export interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  memoryUsage: number;
  networkLatency: number;
  cacheHitRate: number;
}

export interface AITask {
  id: string;
  type: 'summarization' | 'sentiment_analysis' | 'topic_modeling' | 'translation' | 'fact_checking';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  completedAt?: string;
  result?: any;
  error?: string;
}

export interface APIResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  errors?: string[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: string;
  id: string;
}

export interface PWAInstallPrompt {
  isInstallable: boolean;
  isInstalled: boolean;
  deferredPrompt?: any;
  install: () => Promise<void>;
}

export interface OfflineQueue {
  id: string;
  action: string;
  payload: any;
  timestamp: string;
  retryCount: number;
  maxRetries: number;
}

export interface CacheStrategy {
  name: string;
  maxEntries: number;
  maxAgeSeconds: number;
  strategy: 'cache-first' | 'network-first' | 'stale-while-revalidate';
}

export interface FeatureFlag {
  name: string;
  enabled: boolean;
  percentage?: number;
  userGroups?: string[];
  startDate?: string;
  endDate?: string;
}

export interface Experiment {
  id: string;
  name: string;
  description: string;
  variants: ExperimentVariant[];
  status: 'draft' | 'running' | 'completed' | 'paused';
  startDate?: string;
  endDate?: string;
}

export interface ExperimentVariant {
  id: string;
  name: string;
  traffic: number; // percentage
  config: Record<string, any>;
}

export interface UserExperiment {
  userId: string;
  experimentId: string;
  variantId: string;
  enrolledAt: string;
}

export interface MonitoringEvent {
  type: 'error' | 'performance' | 'user_action' | 'feature_usage';
  name: string;
  data: Record<string, any>;
  timestamp: string;
  userId?: string;
  sessionId?: string;
  url?: string;
}

export interface ErrorReport {
  id: string;
  message: string;
  stack?: string;
  userAgent: string;
  url: string;
  timestamp: string;
  userId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'investigating' | 'resolved' | 'ignored';
}

export interface PerformanceReport {
  id: string;
  url: string;
  loadTime: number;
  domContentLoaded: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;
  cumulativeLayoutShift: number;
  firstInputDelay: number;
  timestamp: string;
  userId?: string;
  deviceInfo: {
    userAgent: string;
    viewport: { width: number; height: number };
    connection?: string;
  };
}