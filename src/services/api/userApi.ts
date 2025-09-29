import { apiClient } from './client';
import { Summary } from '../../../types';
import {
  UserProfile,
  UserPreferences,
  ReadingSession,
  Achievement,
  Collection,
  SocialFeature,
  Comment,
  APIResponse
} from '@/types';

export class UserAPI {
  // Authentication
  static async login(credentials: { email: string; password: string }): Promise<APIResponse<{ user: UserProfile; token: string }>> {
    return apiClient.post<{ user: UserProfile; token: string }>('/auth/login', credentials);
  }

  static async register(userData: { name: string; email: string; password: string }): Promise<APIResponse<{ user: UserProfile; token: string }>> {
    return apiClient.post<{ user: UserProfile; token: string }>('/auth/register', userData);
  }

  static async logout(): Promise<APIResponse<void>> {
    return apiClient.post<void>('/auth/logout');
  }

  static async refreshToken(): Promise<APIResponse<{ token: string }>> {
    return apiClient.post<{ token: string }>('/auth/refresh');
  }

  static async forgotPassword(email: string): Promise<APIResponse<void>> {
    return apiClient.post<void>('/auth/forgot-password', { email });
  }

  static async resetPassword(token: string, password: string): Promise<APIResponse<void>> {
    return apiClient.post<void>('/auth/reset-password', { token, password });
  }

  static async verifyEmail(token: string): Promise<APIResponse<void>> {
    return apiClient.post<void>('/auth/verify-email', { token });
  }

  // User profile
  static async getProfile(): Promise<APIResponse<UserProfile>> {
    return apiClient.get<UserProfile>('/user/profile');
  }

  static async updateProfile(updates: Partial<UserProfile>): Promise<APIResponse<UserProfile>> {
    return apiClient.put<UserProfile>('/user/profile', updates);
  }

  static async uploadAvatar(file: File): Promise<APIResponse<{ avatarUrl: string }>> {
    const formData = new FormData();
    formData.append('avatar', file);

    return apiClient.post<{ avatarUrl: string }>('/user/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  static async deleteAccount(password: string): Promise<APIResponse<void>> {
    return apiClient.post<void>('/user/delete', { password });
  }

  // User preferences
  static async getPreferences(): Promise<APIResponse<UserPreferences>> {
    return apiClient.get<UserPreferences>('/user/preferences');
  }

  static async updatePreferences(preferences: Partial<UserPreferences>): Promise<APIResponse<UserPreferences>> {
    return apiClient.put<UserPreferences>('/user/preferences', preferences);
  }

  static async resetPreferences(): Promise<APIResponse<UserPreferences>> {
    return apiClient.post<UserPreferences>('/user/preferences/reset');
  }

  // Reading sessions
  static async getReadingSessions(pagination?: { page?: number; limit?: number }): Promise<APIResponse<ReadingSession[]>> {
    return apiClient.get<ReadingSession[]>('/user/reading-sessions', {
      params: pagination
    });
  }

  static async getReadingSession(id: string): Promise<APIResponse<ReadingSession>> {
    return apiClient.get<ReadingSession>(`/user/reading-sessions/${id}`);
  }

  static async startReadingSession(): Promise<APIResponse<{ sessionId: string }>> {
    return apiClient.post<{ sessionId: string }>('/user/reading-sessions/start');
  }

  static async endReadingSession(sessionId: string, data?: { articlesRead?: string[]; totalTime?: number }): Promise<APIResponse<ReadingSession>> {
    return apiClient.post<ReadingSession>(`/user/reading-sessions/${sessionId}/end`, data);
  }

  static async getReadingStats(timeRange?: string): Promise<APIResponse<{
    totalSessions: number;
    totalTime: number;
    averageSessionTime: number;
    articlesRead: number;
    streak: { current: number; longest: number };
  }>> {
    return apiClient.get('/user/reading-stats', {
      params: { timeRange }
    });
  }

  // Interests
  static async getInterests(): Promise<APIResponse<{ [tag: string]: { score: number; lastInteraction: number } }>> {
    return apiClient.get('/user/interests');
  }

  static async updateInterest(tag: string, score: number): Promise<APIResponse<void>> {
    return apiClient.put<void>(`/user/interests/${encodeURIComponent(tag)}`, { score });
  }

  static async removeInterest(tag: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/user/interests/${encodeURIComponent(tag)}`);
  }

  static async getRecommendations(limit?: number): Promise<APIResponse<Summary[]>> {
    return apiClient.get<Summary[]>('/user/recommendations', {
      params: { limit }
    });
  }

  // Collections
  static async getCollections(): Promise<APIResponse<Collection[]>> {
    return apiClient.get<Collection[]>('/user/collections');
  }

  static async getCollection(id: string): Promise<APIResponse<Collection>> {
    return apiClient.get<Collection>(`/user/collections/${id}`);
  }

  static async createCollection(collection: Omit<Collection, 'id' | 'createdAt' | 'updatedAt' | 'articleCount'>): Promise<APIResponse<Collection>> {
    return apiClient.post<Collection>('/user/collections', collection);
  }

  static async updateCollection(id: string, updates: Partial<Collection>): Promise<APIResponse<Collection>> {
    return apiClient.put<Collection>(`/user/collections/${id}`, updates);
  }

  static async deleteCollection(id: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/user/collections/${id}`);
  }

  static async addToCollection(collectionId: string, summaryId: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/user/collections/${collectionId}/add`, { summaryId });
  }

  static async removeFromCollection(collectionId: string, summaryId: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/user/collections/${collectionId}/remove`, { summaryId });
  }

  // Achievements
  static async getAchievements(): Promise<APIResponse<Achievement[]>> {
    return apiClient.get<Achievement[]>('/user/achievements');
  }

  static async getAchievement(id: string): Promise<APIResponse<Achievement>> {
    return apiClient.get<Achievement>(`/user/achievements/${id}`);
  }

  // Social features
  static async getSocialFeatures(summaryId: string): Promise<APIResponse<SocialFeature>> {
    return apiClient.get<SocialFeature>(`/user/social/${summaryId}`);
  }

  static async addComment(summaryId: string, content: string, parentId?: string): Promise<APIResponse<Comment>> {
    return apiClient.post<Comment>(`/user/social/${summaryId}/comments`, { content, parentId });
  }

  static async likeSummary(summaryId: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/user/social/${summaryId}/like`);
  }

  static async unlikeSummary(summaryId: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/user/social/${summaryId}/like`);
  }

  static async shareSummary(summaryId: string, platform: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/user/social/${summaryId}/share`, { platform });
  }

  static async bookmarkSummary(summaryId: string, collectionId?: string): Promise<APIResponse<void>> {
    return apiClient.post<void>(`/user/social/${summaryId}/bookmark`, { collectionId });
  }

  static async removeBookmark(summaryId: string): Promise<APIResponse<void>> {
    return apiClient.delete<void>(`/user/social/${summaryId}/bookmark`);
  }

  // Activity feed
  static async getActivityFeed(pagination?: { page?: number; limit?: number }): Promise<APIResponse<{
    activities: Array<{
      id: string;
      type: 'read' | 'liked' | 'commented' | 'shared' | 'bookmarked';
      summaryId: string;
      timestamp: string;
      metadata?: any;
    }>;
  }>> {
    return apiClient.get('/user/activity', {
      params: pagination
    });
  }

  // Data export/import
  static async exportUserData(): Promise<APIResponse<Blob>> {
    return apiClient.get<Blob>('/user/export', {
      responseType: 'blob'
    });
  }

  static async importUserData(file: File): Promise<APIResponse<{ imported: string[]; errors: string[] }>> {
    const formData = new FormData();
    formData.append('data', file);

    return apiClient.post<{ imported: string[]; errors: string[] }>('/user/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  static async deleteUserData(): Promise<APIResponse<void>> {
    return apiClient.delete<void>('/user/data');
  }

  // Privacy settings
  static async updatePrivacySettings(settings: {
    profileVisibility?: 'public' | 'private';
    dataCollection?: boolean;
    analyticsOptOut?: boolean;
    shareReadingHistory?: boolean;
  }): Promise<APIResponse<void>> {
    return apiClient.put<void>('/user/privacy', settings);
  }

  static async downloadUserData(): Promise<APIResponse<Blob>> {
    return apiClient.get<Blob>('/user/download-data', {
      responseType: 'blob'
    });
  }

  // Subscription
  static async getSubscription(): Promise<APIResponse<{
    type: 'free' | 'premium' | 'enterprise';
    features: string[];
    expiresAt?: string;
  }>> {
    return apiClient.get('/user/subscription');
  }

  static async upgradeSubscription(plan: string, paymentMethod?: string): Promise<APIResponse<{ subscriptionId: string }>> {
    return apiClient.post<{ subscriptionId: string }>('/user/subscription/upgrade', { plan, paymentMethod });
  }

  static async cancelSubscription(): Promise<APIResponse<void>> {
    return apiClient.post<void>('/user/subscription/cancel');
  }
}

export default UserAPI;