import { apiClient } from './client';
import {
  NewsCluster,
  Summary,
  SearchQuery,
  SearchResult,
  TrendingTopic,
  GeographicData,
  APIResponse
} from '@/types';

export interface NewsFilters {
  sentiment?: 'Positive' | 'Negative' | 'Neutral';
  sources?: string[];
  dateRange?: { start: string; end: string };
  tags?: string[];
  minScore?: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: 'date' | 'relevance' | 'popularity' | 'sentiment';
  sortOrder?: 'asc' | 'desc';
}

export class NewsAPI {
  // News clusters
  static async fetchClusters(): Promise<APIResponse<NewsCluster[]>> {
    return apiClient.get<NewsCluster[]>('/news/clusters');
  }

  static async fetchCluster(id: string): Promise<APIResponse<NewsCluster>> {
    return apiClient.get<NewsCluster>(`/news/clusters/${id}`);
  }

  static async createCluster(cluster: Omit<NewsCluster, 'id'>): Promise<APIResponse<NewsCluster>> {
    return apiClient.post<NewsCluster>('/news/clusters', cluster);
  }

  static async updateCluster(id: string, cluster: Partial<NewsCluster>): Promise<APIResponse<NewsCluster>> {
    return apiClient.put<NewsCluster>(`/news/clusters/${id}`, cluster);
  }

  static async deleteCluster(id: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/news/clusters/${id}`);
  }

  // Summaries
  static async fetchSummaries(filters?: NewsFilters, pagination?: PaginationParams): Promise<APIResponse<Summary[]>> {
    return apiClient.get<Summary[]>('/news/summaries', {
      params: { ...filters, ...pagination }
    });
  }

  static async fetchSummary(id: string): Promise<APIResponse<Summary>> {
    return apiClient.get<Summary>(`/news/summaries/${id}`);
  }

  static async generateSummaries(clusters: NewsCluster[]): Promise<APIResponse<Summary[]>> {
    return apiClient.post<Summary[]>('/news/summaries/generate', { clusters });
  }

  static async updateSummary(id: string, summary: Partial<Summary>): Promise<APIResponse<Summary>> {
    return apiClient.put<Summary>(`/news/summaries/${id}`, summary);
  }

  static async deleteSummary(id: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/news/summaries/${id}`);
  }

  static async likeSummary(id: string): Promise<APIResponse<{ likes: number }>> {
    return apiClient.post<{ likes: number }>(`/news/summaries/${id}/like`);
  }

  static async unlikeSummary(id: string): Promise<APIResponse<{ likes: number }>> {
    return apiClient.delete<{ likes: number }>(`/news/summaries/${id}/like`);
  }

  static async bookmarkSummary(id: string, collectionId?: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/news/summaries/${id}/bookmark`, { collectionId });
  }

  static async removeBookmark(id: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/news/summaries/${id}/bookmark`);
  }

  // Search
  static async search(query: SearchQuery): Promise<APIResponse<SearchResult[]>> {
    return apiClient.post<SearchResult[]>('/news/search', query);
  }

  static async getSearchSuggestions(query: string): Promise<APIResponse<string[]>> {
    return apiClient.get<string[]>('/news/search/suggestions', {
      params: { q: query }
    });
  }

  // Trending topics
  static async getTrendingTopics(timeRange?: string): Promise<APIResponse<TrendingTopic[]>> {
    return apiClient.get<TrendingTopic[]>('/news/trending', {
      params: { timeRange }
    });
  }

  static async getTrendingTopic(id: string): Promise<APIResponse<TrendingTopic>> {
    return apiClient.get<TrendingTopic>(`/news/trending/${id}`);
  }

  // Geographic data
  static async getGeographicData(): Promise<APIResponse<GeographicData[]>> {
    return apiClient.get<GeographicData[]>('/news/geographic');
  }

  static async getGeographicDataByCountry(country: string): Promise<APIResponse<GeographicData>> {
    return apiClient.get<GeographicData>(`/news/geographic/${country}`);
  }

  // RSS Feeds
  static async validateRssFeed(url: string): Promise<APIResponse<{ isValid: boolean; articles: any[] }>> {
    return apiClient.post<{ isValid: boolean; articles: any[] }>('/news/rss/validate', { url });
  }

  static async addRssSource(url: string, name: string): Promise<APIResponse<{ id: string }>> {
    return apiClient.post<{ id: string }>('/news/rss/sources', { url, name });
  }

  static async getRssSources(): Promise<APIResponse<{ id: string; name: string; url: string; status: string }[]>> {
    return apiClient.get<{ id: string; name: string; url: string; status: string }[]>('/news/rss/sources');
  }

  static async updateRssSource(id: string, updates: { name?: string; url?: string }): Promise<APIResponse<void>> {
    return apiClient.put<void>(`/news/rss/sources/${id}`, updates);
  }

  static async deleteRssSource(id: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/news/rss/sources/${id}`);
  }

  static async refreshRssSource(id: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/news/rss/sources/${id}/refresh`);
  }

  // URL Summarization
  static async summarizeUrl(url: string): Promise<APIResponse<Summary>> {
    return apiClient.post<Summary>('/news/summarize-url', { url });
  }

  static async summarizeText(text: string, title?: string): Promise<APIResponse<Summary>> {
    return apiClient.post<Summary>('/news/summarize-text', { text, title });
  }

  // Batch operations
  static async bulkUpdateSummaries(updates: { id: string; data: Partial<Summary> }[]): Promise<APIResponse<void>> {
    return apiClient.post<void>('/news/summaries/bulk-update', { updates });
  }

  static async bulkDeleteSummaries(ids: string[]): Promise<APIResponse<void>> {
    return apiClient.post<void>('/news/summaries/bulk-delete', { ids });
  }

  // Analytics and insights
  static async getSummaryAnalytics(id: string): Promise<APIResponse<{
    views: number;
    likes: number;
    shares: number;
    avgReadTime: number;
    completionRate: number;
  }>> {
    return apiClient.get(`/news/summaries/${id}/analytics`);
  }

  static async getTopicInsights(topicId: string): Promise<APIResponse<{
    relatedTopics: string[];
    sentimentTrend: { date: string; sentiment: string }[];
    sourceDiversity: { source: string; count: number }[];
    keyEntities: string[];
  }>> {
    return apiClient.get(`/news/topics/${topicId}/insights`);
  }

  // Export/Import
  static async exportSummaries(format: 'json' | 'csv' | 'pdf' = 'json', filters?: NewsFilters): Promise<APIResponse<Blob>> {
    return apiClient.get<Blob>('/news/export', {
      params: { format, ...filters },
      responseType: 'blob'
    });
  }

  static async importSummaries(file: File, format: 'json' | 'csv' = 'json'): Promise<APIResponse<{ imported: number; errors: string[] }>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('format', format);

    return apiClient.post<{ imported: number; errors: string[] }>('/news/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }
}

export default NewsAPI;