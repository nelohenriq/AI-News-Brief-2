import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  AnalyticsData,
  PerformanceMetrics,
  ErrorReport,
  PerformanceReport,
  MonitoringEvent,
  TrendingTopic,
  GeographicData,
  VisualizationData
} from '@/types';

export interface AnalyticsState {
  analyticsData: AnalyticsData | null;
  isLoading: boolean;
  error: string | null;
  performanceMetrics: PerformanceMetrics[];
  errorReports: ErrorReport[];
  performanceReports: PerformanceReport[];
  monitoringEvents: MonitoringEvent[];
  trendingTopics: TrendingTopic[];
  geographicData: GeographicData[];
  visualizationData: VisualizationData | null;
  realTimeMetrics: {
    activeUsers: number;
    articlesPerMinute: number;
    averageResponseTime: number;
    errorRate: number;
  };
  timeRange: {
    start: string;
    end: string;
    period: '1h' | '24h' | '7d' | '30d' | '90d' | '1y';
  };
  refreshInterval: number; // in seconds
  lastUpdated: string | null;
}

const initialState: AnalyticsState = {
  analyticsData: null,
  isLoading: false,
  error: null,
  performanceMetrics: [],
  errorReports: [],
  performanceReports: [],
  monitoringEvents: [],
  trendingTopics: [],
  geographicData: [],
  visualizationData: null,
  realTimeMetrics: {
    activeUsers: 0,
    articlesPerMinute: 0,
    averageResponseTime: 0,
    errorRate: 0,
  },
  timeRange: {
    start: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Last 24 hours
    end: new Date().toISOString(),
    period: '24h',
  },
  refreshInterval: 30, // 30 seconds
  lastUpdated: null,
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    // Analytics data management
    setAnalyticsData: (state, action: PayloadAction<AnalyticsData>) => {
      state.analyticsData = action.payload;
      state.lastUpdated = new Date().toISOString();
    },
    updateAnalyticsData: (state, action: PayloadAction<Partial<AnalyticsData>>) => {
      if (state.analyticsData) {
        state.analyticsData = { ...state.analyticsData, ...action.payload };
      } else {
        state.analyticsData = action.payload as AnalyticsData;
      }
      state.lastUpdated = new Date().toISOString();
    },
    // Performance metrics
    addPerformanceMetric: (state, action: PayloadAction<PerformanceMetrics>) => {
      state.performanceMetrics.unshift(action.payload);
      // Keep only last 1000 metrics
      if (state.performanceMetrics.length > 1000) {
        state.performanceMetrics = state.performanceMetrics.slice(0, 1000);
      }
    },
    clearPerformanceMetrics: (state) => {
      state.performanceMetrics = [];
    },
    // Error reporting
    addErrorReport: (state, action: PayloadAction<ErrorReport>) => {
      state.errorReports.unshift(action.payload);
      // Keep only last 500 error reports
      if (state.errorReports.length > 500) {
        state.errorReports = state.errorReports.slice(0, 500);
      }
    },
    updateErrorReport: (state, action: PayloadAction<{ id: string; updates: Partial<ErrorReport> }>) => {
      const report = state.errorReports.find(r => r.id === action.payload.id);
      if (report) {
        Object.assign(report, action.payload.updates);
      }
    },
    // Performance reporting
    addPerformanceReport: (state, action: PayloadAction<PerformanceReport>) => {
      state.performanceReports.unshift(action.payload);
      // Keep only last 100 performance reports
      if (state.performanceReports.length > 100) {
        state.performanceReports = state.performanceReports.slice(0, 100);
      }
    },
    // Monitoring events
    addMonitoringEvent: (state, action: PayloadAction<MonitoringEvent>) => {
      state.monitoringEvents.unshift(action.payload);
      // Keep only last 2000 events
      if (state.monitoringEvents.length > 2000) {
        state.monitoringEvents = state.monitoringEvents.slice(0, 2000);
      }
    },
    clearMonitoringEvents: (state) => {
      state.monitoringEvents = [];
    },
    // Trending topics
    setTrendingTopics: (state, action: PayloadAction<TrendingTopic[]>) => {
      state.trendingTopics = action.payload;
    },
    addTrendingTopic: (state, action: PayloadAction<TrendingTopic>) => {
      const existingIndex = state.trendingTopics.findIndex(t => t.id === action.payload.id);
      if (existingIndex >= 0) {
        state.trendingTopics[existingIndex] = action.payload;
      } else {
        state.trendingTopics.unshift(action.payload);
      }
      // Keep only top 50 trending topics
      if (state.trendingTopics.length > 50) {
        state.trendingTopics = state.trendingTopics.slice(0, 50);
      }
    },
    removeTrendingTopic: (state, action: PayloadAction<string>) => {
      state.trendingTopics = state.trendingTopics.filter(t => t.id !== action.payload);
    },
    // Geographic data
    setGeographicData: (state, action: PayloadAction<GeographicData[]>) => {
      state.geographicData = action.payload;
    },
    updateGeographicData: (state, action: PayloadAction<{ country: string; updates: Partial<GeographicData> }>) => {
      const data = state.geographicData.find(d => d.country === action.payload.country);
      if (data) {
        Object.assign(data, action.payload.updates);
      }
    },
    // Visualization data
    setVisualizationData: (state, action: PayloadAction<VisualizationData>) => {
      state.visualizationData = action.payload;
    },
    // Real-time metrics
    updateRealTimeMetrics: (state, action: PayloadAction<Partial<AnalyticsState['realTimeMetrics']>>) => {
      state.realTimeMetrics = { ...state.realTimeMetrics, ...action.payload };
    },
    // Time range management
    setTimeRange: (state, action: PayloadAction<{ start: string; end: string; period: AnalyticsState['timeRange']['period'] }>) => {
      state.timeRange = action.payload;
    },
    setRefreshInterval: (state, action: PayloadAction<number>) => {
      state.refreshInterval = action.payload;
    },
    // Data export - placeholder for triggering export functionality
    // Note: Export logic should be handled in components or thunks, not in reducers
    exportAnalyticsData: (state) => {
      // This reducer serves as a placeholder for export actions
      // Actual export functionality should be implemented in components or async thunks
      // where side effects like file downloads are appropriate
    },
    // Data cleanup
    clearOldData: (state, action: PayloadAction<{ daysToKeep: number }>) => {
      const cutoffDate = new Date(Date.now() - action.payload.daysToKeep * 24 * 60 * 60 * 1000);

      state.performanceMetrics = state.performanceMetrics.filter(
        m => new Date(m.loadTime) > cutoffDate
      );

      state.errorReports = state.errorReports.filter(
        r => new Date(r.timestamp) > cutoffDate
      );

      state.performanceReports = state.performanceReports.filter(
        r => new Date(r.timestamp) > cutoffDate
      );

      state.monitoringEvents = state.monitoringEvents.filter(
        e => new Date(e.timestamp) > cutoffDate
      );
    },
    // Reset analytics
    resetAnalytics: (state) => {
      state.analyticsData = null;
      state.performanceMetrics = [];
      state.errorReports = [];
      state.performanceReports = [];
      state.monitoringEvents = [];
      state.trendingTopics = [];
      state.geographicData = [];
      state.visualizationData = null;
      state.realTimeMetrics = {
        activeUsers: 0,
        articlesPerMinute: 0,
        averageResponseTime: 0,
        errorRate: 0,
      };
      state.lastUpdated = null;
    },
  },
});

export const {
  setLoading,
  setError,
  setAnalyticsData,
  updateAnalyticsData,
  addPerformanceMetric,
  clearPerformanceMetrics,
  addErrorReport,
  updateErrorReport,
  addPerformanceReport,
  addMonitoringEvent,
  clearMonitoringEvents,
  setTrendingTopics,
  addTrendingTopic,
  removeTrendingTopic,
  setGeographicData,
  updateGeographicData,
  setVisualizationData,
  updateRealTimeMetrics,
  setTimeRange,
  setRefreshInterval,
  exportAnalyticsData,
  clearOldData,
  resetAnalytics,
} = analyticsSlice.actions;

export default analyticsSlice.reducer;