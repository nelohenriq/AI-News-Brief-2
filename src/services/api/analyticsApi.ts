import { apiClient } from './client';
import { AnalyticsData, PerformanceReport, ErrorReport } from '@/types';
import { ApiResponse } from './client';

export interface AnalyticsQuery {
  startDate?: string;
  endDate?: string;
  period?: '1h' | '24h' | '7d' | '30d' | '90d' | '1y';
  metrics?: string[];
  groupBy?: string;
}

export class AnalyticsAPI {
  // Core analytics data
  static async getAnalyticsData(query?: AnalyticsQuery): Promise<ApiResponse<AnalyticsData>> {
    return apiClient.get<AnalyticsData>('/analytics/data', {
      params: query
    });
  }

  static async getRealTimeMetrics(): Promise<ApiResponse<{
    activeUsers: number;
    articlesPerMinute: number;
    averageResponseTime: number;
    errorRate: number;
    serverLoad: number;
  }>> {
    return apiClient.get('/analytics/realtime');
  }

  // Performance analytics
  static async getPerformanceMetrics(query?: AnalyticsQuery): Promise<ApiResponse<PerformanceReport[]>> {
    return apiClient.get<PerformanceReport[]>('/analytics/performance', {
      params: query
    });
  }

  static async getPerformanceReport(id: string): Promise<ApiResponse<PerformanceReport>> {
    return apiClient.get<PerformanceReport>(`/analytics/performance/${id}`);
  }

  static async createPerformanceReport(report: Omit<PerformanceReport, 'id' | 'timestamp'>): Promise<ApiResponse<PerformanceReport>> {
    return apiClient.post<PerformanceReport>('/analytics/performance', report);
  }

  // Error analytics
  static async getErrorReports(query?: AnalyticsQuery & { severity?: string; status?: string }): Promise<ApiResponse<ErrorReport[]>> {
    return apiClient.get<ErrorReport[]>('/analytics/errors', {
      params: query
    });
  }

  static async getErrorReport(id: string): Promise<ApiResponse<ErrorReport>> {
    return apiClient.get<ErrorReport>(`/analytics/errors/${id}`);
  }

  static async updateErrorReport(id: string, updates: Partial<ErrorReport>): Promise<ApiResponse<ErrorReport>> {
    return apiClient.put<ErrorReport>(`/analytics/errors/${id}`, updates);
  }

  static async resolveErrorReport(id: string): Promise<ApiResponse<void>> {
    return apiClient.post<void>(`/analytics/errors/${id}/resolve`);
  }

  static async bulkResolveErrors(ids: string[]): Promise<ApiResponse<void>> {
    return apiClient.post<void>('/analytics/errors/bulk-resolve', { ids });
  }

  // User behavior analytics
  static async getUserBehaviorAnalytics(query?: AnalyticsQuery): Promise<ApiResponse<{
    pageViews: { page: string; views: number; uniqueUsers: number }[];
    sessionDuration: { average: number; median: number; distribution: number[] };
    bounceRate: number;
    conversionRate: number;
    topPages: string[];
    userFlow: { from: string; to: string; count: number }[];
  }>> {
    return apiClient.get('/analytics/user-behavior', {
      params: query
    });
  }

  static async getReadingPatterns(query?: AnalyticsQuery): Promise<ApiResponse<{
    peakReadingHours: { hour: number; count: number }[];
    averageSessionLength: number;
    topicPreferences: { topic: string; sessions: number; totalTime: number }[];
    deviceBreakdown: { device: string; percentage: number }[];
    geographicDistribution: { country: string; users: number; percentage: number }[];
  }>> {
    return apiClient.get('/analytics/reading-patterns', {
      params: query
    });
  }

  // Content analytics
  static async getContentAnalytics(query?: AnalyticsQuery): Promise<ApiResponse<{
    topTopics: { topic: string; views: number; engagement: number }[];
    sentimentDistribution: { sentiment: string; count: number; percentage: number }[];
    sourcePerformance: { source: string; articles: number; avgEngagement: number }[];
    viralContent: { summaryId: string; shares: number; likes: number; comments: number }[];
    contentGaps: string[];
  }>> {
    return apiClient.get('/analytics/content', {
      params: query
    });
  }

  static async getTopicTrends(topic: string, days: number = 30): Promise<ApiResponse<{
    trend: { date: string; count: number; sentiment: string }[];
    relatedTopics: string[];
    peakDates: string[];
    seasonalPattern?: { pattern: string; confidence: number };
  }>> {
    return apiClient.get(`/analytics/topics/${encodeURIComponent(topic)}/trends`, {
      params: { days }
    });
  }

  // A/B testing and experiments
  static async getExperiments(): Promise<ApiResponse<{
    experiments: Array<{
      id: string;
      name: string;
      description: string;
      status: 'draft' | 'running' | 'completed' | 'paused';
      variants: Array<{
        id: string;
        name: string;
        traffic: number;
        conversions: number;
        conversionRate: number;
      }>;
      startDate?: string;
      endDate?: string;
      results?: any;
    }>;
  }>> {
    return apiClient.get('/analytics/experiments');
  }

  static async createExperiment(experiment: {
    name: string;
    description: string;
    variants: Array<{ name: string; traffic: number; config: any }>;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<{ experimentId: string }>> {
    return apiClient.post<{ experimentId: string }>('/analytics/experiments', experiment);
  }

  static async updateExperiment(id: string, updates: any): Promise<ApiResponse<void>> {
    return apiClient.put<void>(`/analytics/experiments/${id}`, updates);
  }

  static async deleteExperiment(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(`/analytics/experiments/${id}`);
  }

  static async getExperimentResults(id: string): Promise<ApiResponse<{
    experimentId: string;
    variantResults: Array<{
      variantId: string;
      conversions: number;
      totalUsers: number;
      conversionRate: number;
      confidence: number;
      statisticalSignificance: boolean;
    }>;
    winner?: string;
    recommendation?: string;
  }>> {
    return apiClient.get(`/analytics/experiments/${id}/results`);
  }

  // Custom dashboards
  static async getDashboards(): Promise<ApiResponse<{
    dashboards: Array<{
      id: string;
      name: string;
      description: string;
      widgets: Array<{
        id: string;
        type: string;
        title: string;
        config: any;
        position: { x: number; y: number; width: number; height: number };
      }>;
      isPublic: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
  }>> {
    return apiClient.get('/analytics/dashboards');
  }

  static async createDashboard(dashboard: {
    name: string;
    description?: string;
    widgets: any[];
    isPublic?: boolean;
  }): Promise<ApiResponse<{ dashboardId: string }>> {
    return apiClient.post<{ dashboardId: string }>('/analytics/dashboards', dashboard);
  }

  static async updateDashboard(id: string, updates: any): Promise<ApiResponse<void>> {
    return apiClient.put<void>(`/analytics/dashboards/${id}`, updates);
  }

  static async deleteDashboard(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(`/analytics/dashboards/${id}`);
  }

  // Data export
  static async exportAnalytics(format: 'json' | 'csv' | 'pdf' = 'json', query?: AnalyticsQuery): Promise<ApiResponse<Blob>> {
    return apiClient.get<Blob>('/analytics/export', {
      params: { format, ...query },
      responseType: 'blob'
    });
  }

  static async exportReport(reportId: string, format: 'pdf' | 'excel' = 'pdf'): Promise<ApiResponse<Blob>> {
    return apiClient.get<Blob>(`/analytics/reports/${reportId}/export`, {
      params: { format },
      responseType: 'blob'
    });
  }

  // Alerts and monitoring
  static async getAlerts(): Promise<ApiResponse<{
    alerts: Array<{
      id: string;
      type: 'error_rate' | 'performance' | 'user_engagement' | 'content_quality';
      severity: 'low' | 'medium' | 'high' | 'critical';
      title: string;
      message: string;
      metric: string;
      threshold: number;
      currentValue: number;
      createdAt: string;
      acknowledged: boolean;
    }>;
  }>> {
    return apiClient.get('/analytics/alerts');
  }

  static async acknowledgeAlert(id: string): Promise<ApiResponse<void>> {
    return apiClient.post<void>(`/analytics/alerts/${id}/acknowledge`);
  }

  static async createAlert(alert: {
    type: string;
    title: string;
    message: string;
    metric: string;
    threshold: number;
    severity: string;
  }): Promise<ApiResponse<{ alertId: string }>> {
    return apiClient.post<{ alertId: string }>('/analytics/alerts', alert);
  }

  static async deleteAlert(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(`/analytics/alerts/${id}`);
  }

  // Predictive analytics
  static async getPredictions(metric: string, days: number = 7): Promise<ApiResponse<{
    predictions: { date: string; value: number; confidence: number }[];
    trend: 'increasing' | 'decreasing' | 'stable';
    seasonality?: { pattern: string; strength: number };
  }>> {
    return apiClient.get(`/analytics/predictions/${metric}`, {
      params: { days }
    });
  }

  static async getAnomalyDetection(query?: AnalyticsQuery): Promise<ApiResponse<{
    anomalies: Array<{
      id: string;
      metric: string;
      timestamp: string;
      expectedValue: number;
      actualValue: number;
      deviation: number;
      severity: 'low' | 'medium' | 'high';
      description: string;
    }>;
  }>> {
    return apiClient.get('/analytics/anomalies', {
      params: query
    });
  }

  // Cohort analysis
  static async getCohortAnalysis(metric: string, cohorts: string[]): Promise<ApiResponse<{
    cohorts: Array<{
      name: string;
      users: number;
      data: { date: string; value: number; retention?: number }[];
    }>;
    insights: string[];
  }>> {
    return apiClient.post('/analytics/cohorts', { metric, cohorts });
  }

  // Funnel analysis
  static async getFunnelAnalysis(funnelId: string, query?: AnalyticsQuery): Promise<ApiResponse<{
    steps: Array<{
      name: string;
      users: number;
      conversionRate: number;
      dropOff: number;
    }>;
    overallConversion: number;
    insights: string[];
  }>> {
    return apiClient.get(`/analytics/funnels/${funnelId}`, {
      params: query
    });
  }

  // Custom metrics
  static async createCustomMetric(metric: {
    name: string;
    description: string;
    formula: string;
    category: string;
  }): Promise<ApiResponse<{ metricId: string }>> {
    return apiClient.post<{ metricId: string }>('/analytics/metrics', metric);
  }

  static async getCustomMetrics(): Promise<ApiResponse<{
    metrics: Array<{
      id: string;
      name: string;
      description: string;
      formula: string;
      category: string;
      createdAt: string;
    }>;
  }>> {
    return apiClient.get('/analytics/metrics');
  }

  static async deleteCustomMetric(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(`/analytics/metrics/${id}`);
  }
}

export default AnalyticsAPI;