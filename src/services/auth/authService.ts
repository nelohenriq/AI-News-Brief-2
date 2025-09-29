import { UserProfile, UserPreferences } from '@/types';
import { apiClient } from '../api/client';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
  savedAt: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  error: string | null;
}

class AuthService {
  private static readonly TOKEN_KEY = 'auth_tokens';
  private static readonly USER_KEY = 'auth_user';
  private static readonly REFRESH_THRESHOLD = 5 * 60 * 1000; // 5 minutes before expiry

  // Token management
  static saveTokens(tokens: AuthTokens): void {
    try {
      localStorage.setItem(this.TOKEN_KEY, JSON.stringify({
        ...tokens,
        savedAt: Date.now(),
      }));
    } catch (error) {
      console.error('Failed to save auth tokens:', error);
    }
  }

  static getTokens(): AuthTokens | null {
    try {
      const stored = localStorage.getItem(this.TOKEN_KEY);
      if (!stored) return null;

      const tokens = JSON.parse(stored);

      // Check if tokens are expired
      if (this.isTokenExpired(tokens)) {
        this.clearTokens();
        return null;
      }

      return tokens;
    } catch (error) {
      console.error('Failed to get auth tokens:', error);
      return null;
    }
  }

  static clearTokens(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
      apiClient.removeAuthToken();
    } catch (error) {
      console.error('Failed to clear auth tokens:', error);
    }
  }

  private static isTokenExpired(tokens: AuthTokens): boolean {
    if (!tokens.savedAt || !tokens.expiresIn) return true;

    const expiryTime = tokens.savedAt + (tokens.expiresIn * 1000);
    const now = Date.now();
    const timeUntilExpiry = expiryTime - now;

    return timeUntilExpiry <= 0 || timeUntilExpiry <= this.REFRESH_THRESHOLD;
  }

  // User management
  static saveUser(user: UserProfile): void {
    try {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Failed to save user data:', error);
    }
  }

  static getUser(): UserProfile | null {
    try {
      const stored = localStorage.getItem(this.USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Failed to get user data:', error);
      return null;
    }
  }

  // Authentication methods
  static async login(credentials: LoginCredentials): Promise<{ user: UserProfile; tokens: AuthTokens }> {
    try {
      const response = await apiClient.post<{ user: UserProfile; token: string }>('/auth/login', {
        email: credentials.email,
        password: credentials.password,
      });

      if (response.success && response.data) {
        const tokens: AuthTokens = {
          accessToken: response.data.token,
          refreshToken: response.data.token, // In real app, refresh token would be separate
          expiresIn: 3600, // 1 hour
          tokenType: 'Bearer',
          savedAt: Date.now(),
        };

        this.saveTokens(tokens);
        this.saveUser(response.data.user);
        apiClient.setAuthToken(response.data.token);

        return { user: response.data.user, tokens };
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Login failed');
    }
  }

  static async register(userData: RegisterData): Promise<{ user: UserProfile; tokens: AuthTokens }> {
    try {
      if (userData.password !== userData.confirmPassword) {
        throw new Error('Passwords do not match');
      }

      if (!userData.acceptTerms) {
        throw new Error('You must accept the terms and conditions');
      }

      const response = await apiClient.post<{ user: UserProfile; token: string }>('/auth/register', {
        name: userData.name,
        email: userData.email,
        password: userData.password,
      });

      if (response.success && response.data) {
        const tokens: AuthTokens = {
          accessToken: response.data.token,
          refreshToken: response.data.token,
          expiresIn: 3600,
          tokenType: 'Bearer',
          savedAt: Date.now(),
        };

        this.saveTokens(tokens);
        this.saveUser(response.data.user);
        apiClient.setAuthToken(response.data.token);

        return { user: response.data.user, tokens };
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      throw new Error(error.message || 'Registration failed');
    }
  }

  static async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout API call failed:', error);
      // Continue with local logout even if API call fails
    } finally {
      this.clearTokens();
    }
  }

  static async refreshToken(): Promise<AuthTokens | null> {
    try {
      const currentTokens = this.getTokens();
      if (!currentTokens?.refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await apiClient.post<{ token: string }>('/auth/refresh');

      if (response.success && response.data) {
        const newTokens: AuthTokens = {
          ...currentTokens,
          accessToken: response.data.token,
          savedAt: Date.now(),
        };

        this.saveTokens(newTokens);
        apiClient.setAuthToken(response.data.token);

        return newTokens;
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      this.clearTokens();
      return null;
    }
  }

  // Password management
  static async forgotPassword(email: string): Promise<void> {
    try {
      const response = await apiClient.post('/auth/forgot-password', { email });

      if (!response.success) {
        throw new Error(response.message || 'Failed to send reset email');
      }
    } catch (error: any) {
      console.error('Forgot password error:', error);
      throw new Error(error.message || 'Failed to send reset email');
    }
  }

  static async resetPassword(token: string, password: string): Promise<void> {
    try {
      const response = await apiClient.post('/auth/reset-password', { token, password });

      if (!response.success) {
        throw new Error(response.message || 'Failed to reset password');
      }
    } catch (error: any) {
      console.error('Reset password error:', error);
      throw new Error(error.message || 'Failed to reset password');
    }
  }

  // Email verification
  static async verifyEmail(token: string): Promise<void> {
    try {
      const response = await apiClient.post('/auth/verify-email', { token });

      if (!response.success) {
        throw new Error(response.message || 'Email verification failed');
      }
    } catch (error: any) {
      console.error('Email verification error:', error);
      throw new Error(error.message || 'Email verification failed');
    }
  }

  static async resendVerificationEmail(): Promise<void> {
    try {
      const response = await apiClient.post('/auth/resend-verification');

      if (!response.success) {
        throw new Error(response.message || 'Failed to resend verification email');
      }
    } catch (error: any) {
      console.error('Resend verification error:', error);
      throw new Error(error.message || 'Failed to resend verification email');
    }
  }

  // Profile management
  static async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const response = await apiClient.put<UserProfile>('/user/profile', updates);

      if (response.success && response.data) {
        const updatedUser = { ...this.getUser()!, ...response.data };
        this.saveUser(updatedUser);
        return updatedUser;
      } else {
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error: any) {
      console.error('Update profile error:', error);
      throw new Error(error.message || 'Failed to update profile');
    }
  }

  static async updatePreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    try {
      const response = await apiClient.put<UserPreferences>('/user/preferences', preferences);

      if (response.success && response.data) {
        const currentUser = this.getUser();
        if (currentUser) {
          const updatedUser = {
            ...currentUser,
            preferences: { ...currentUser.preferences, ...response.data }
          };
          this.saveUser(updatedUser);
        }
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to update preferences');
      }
    } catch (error: any) {
      console.error('Update preferences error:', error);
      throw new Error(error.message || 'Failed to update preferences');
    }
  }

  // Session management
  static async checkSession(): Promise<boolean> {
    const tokens = this.getTokens();
    const user = this.getUser();

    if (!tokens || !user) {
      return false;
    }

    // Check if token needs refresh
    if (this.isTokenExpired(tokens)) {
      const refreshed = await this.refreshToken();
      return refreshed !== null;
    }

    return true;
  }

  static async initializeAuth(): Promise<AuthState> {
    try {
      const isValidSession = await this.checkSession();

      if (isValidSession) {
        const user = this.getUser();
        const tokens = this.getTokens();

        if (user && tokens) {
          apiClient.setAuthToken(tokens.accessToken);
          return {
            isAuthenticated: true,
            user,
            tokens,
            isLoading: false,
            error: null,
          };
        }
      }

      return {
        isAuthenticated: false,
        user: null,
        tokens: null,
        isLoading: false,
        error: null,
      };
    } catch (error) {
      console.error('Auth initialization error:', error);
      return {
        isAuthenticated: false,
        user: null,
        tokens: null,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Auth initialization failed',
      };
    }
  }

  // Social login (placeholder for future implementation)
  static async socialLogin(provider: 'google' | 'github' | 'twitter'): Promise<{ user: UserProfile; tokens: AuthTokens }> {
    // This would integrate with OAuth providers
    throw new Error(`${provider} login not yet implemented`);
  }

  // Account management
  static async deleteAccount(password: string): Promise<void> {
    try {
      const response = await apiClient.post('/user/delete', { password });

      if (!response.success) {
        throw new Error(response.message || 'Failed to delete account');
      }

      this.clearTokens();
    } catch (error: any) {
      console.error('Delete account error:', error);
      throw new Error(error.message || 'Failed to delete account');
    }
  }

  static async exportUserData(): Promise<Blob> {
    try {
      const response = await apiClient.get<Blob>('/user/export', {
        responseType: 'blob'
      } as any);

      if (response.success && response.data) {
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to export user data');
      }
    } catch (error: any) {
      console.error('Export data error:', error);
      throw new Error(error.message || 'Failed to export user data');
    }
  }

  // Utility methods
  static isAuthenticated(): boolean {
    const tokens = this.getTokens();
    const user = this.getUser();
    return !!(tokens && user && !this.isTokenExpired(tokens));
  }

  static getCurrentUser(): UserProfile | null {
    return this.getUser();
  }

  static getAuthHeaders(): { Authorization: string } | {} {
    const tokens = this.getTokens();
    return tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {};
  }
}

export default AuthService;