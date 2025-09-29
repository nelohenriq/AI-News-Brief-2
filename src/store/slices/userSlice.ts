import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  UserProfile,
  UserPreferences,
  ReadingSession,
  Achievement,
  UserInterests,
  Interest,
  Collection,
  SocialFeature,
  Comment,
  Like,
  Bookmark
} from '@/types';

export interface UserState {
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  currentSession: ReadingSession | null;
  interests: UserInterests;
  collections: Collection[];
  achievements: Achievement[];
  socialFeatures: { [summaryId: string]: SocialFeature };
  preferences: UserPreferences;
  readingStreak: {
    current: number;
    longest: number;
    lastReadDate: string | null;
  };
  statistics: {
    totalArticlesRead: number;
    totalReadingTime: number;
    favoriteTopics: string[];
    mostReadSources: string[];
  };
}

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  language: 'en',
  readingSpeed: 'medium',
  notificationSettings: {
    email: false,
    push: true,
    frequency: 'daily',
    topics: [],
  },
  privacySettings: {
    profileVisibility: 'private',
    dataCollection: true,
    analyticsOptOut: false,
    shareReadingHistory: false,
  },
  contentFilters: {
    blockedSources: [],
    preferredSources: [],
    blockedTopics: [],
    preferredTopics: [],
    contentRating: 'all',
  },
};

const initialState: UserState = {
  profile: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  currentSession: null,
  interests: {},
  collections: [],
  achievements: [],
  socialFeatures: {},
  preferences: defaultPreferences,
  readingStreak: {
    current: 0,
    longest: 0,
    lastReadDate: null,
  },
  statistics: {
    totalArticlesRead: 0,
    totalReadingTime: 0,
    favoriteTopics: [],
    mostReadSources: [],
  },
};

// Async thunks
export const loginUser = createAsyncThunk(
  'user/login',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      // This will be replaced with actual API call
      const mockUser: UserProfile = {
        id: 'user-1',
        name: 'Demo User',
        email: credentials.email,
        preferences: defaultPreferences,
        readingHistory: [],
        achievements: [],
      };
      return mockUser;
    } catch (error) {
      return rejectWithValue('Login failed');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'user/logout',
  async (_, { rejectWithValue }) => {
    try {
      // This will be replaced with actual API call
      return true;
    } catch (error) {
      return rejectWithValue('Logout failed');
    }
  }
);

export const updateUserPreferences = createAsyncThunk(
  'user/updatePreferences',
  async (preferences: Partial<UserPreferences>, { getState, rejectWithValue }) => {
    try {
      // This will be replaced with actual API call
      return preferences;
    } catch (error) {
      return rejectWithValue('Failed to update preferences');
    }
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    // Interest management
    addInterest: (state, action: PayloadAction<string>) => {
      const tag = action.payload;
      const now = Date.now();
      const existingInterest = state.interests[tag];

      const newInterest: Interest = {
        score: (existingInterest?.score || 0) + 5, // RECENCY_BOOST
        lastInteraction: now,
      };

      state.interests[tag] = newInterest;
    },
    adjustInterest: (state, action: PayloadAction<{ tag: string; delta: number }>) => {
      const { tag, delta } = action.payload;
      const now = Date.now();
      const existingInterest = state.interests[tag];

      if (existingInterest) {
        const newScore = Math.max(0, existingInterest.score + (delta * 2)); // MANUAL_ADJUSTMENT
        state.interests[tag] = { score: newScore, lastInteraction: now };
      }
    },
    removeInterest: (state, action: PayloadAction<string>) => {
      delete state.interests[action.payload];
    },
    // Reading session management
    startReadingSession: (state) => {
      const now = new Date().toISOString();
      state.currentSession = {
        id: `session-${Date.now()}`,
        startTime: now,
        articlesRead: [],
        totalTimeSpent: 0,
        topicsExplored: [],
        engagementScore: 0,
      };
    },
    endReadingSession: (state) => {
      if (state.currentSession) {
        state.currentSession.endTime = new Date().toISOString();
        const startTime = new Date(state.currentSession.startTime);
        const endTime = new Date(state.currentSession.endTime);
        state.currentSession.totalTimeSpent = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);

        // Update reading streak
        const today = new Date().toISOString().split('T')[0];
        if (state.readingStreak.lastReadDate !== today) {
          if (state.readingStreak.lastReadDate === new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]) {
            state.readingStreak.current += 1;
          } else {
            state.readingStreak.current = 1;
          }
          state.readingStreak.lastReadDate = today;

          if (state.readingStreak.current > state.readingStreak.longest) {
            state.readingStreak.longest = state.readingStreak.current;
          }
        }

        // Update statistics
        state.statistics.totalArticlesRead += state.currentSession.articlesRead.length;
        state.statistics.totalReadingTime += state.currentSession.totalTimeSpent;

        // Add to reading history
        if (state.profile) {
          state.profile.readingHistory.push(state.currentSession);
        }

        state.currentSession = null;
      }
    },
    addArticleToSession: (state, action: PayloadAction<{ summaryId: string; topic: string }>) => {
      if (state.currentSession) {
        if (!state.currentSession.articlesRead.includes(action.payload.summaryId)) {
          state.currentSession.articlesRead.push(action.payload.summaryId);
        }

        if (!state.currentSession.topicsExplored.includes(action.payload.topic)) {
          state.currentSession.topicsExplored.push(action.payload.topic);
        }
      }
    },
    // Collection management
    createCollection: (state, action: PayloadAction<Omit<Collection, 'id' | 'createdAt' | 'updatedAt' | 'articleCount'>>) => {
      const newCollection: Collection = {
        ...action.payload,
        id: `collection-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        articleCount: 0,
      };
      state.collections.push(newCollection);
    },
    updateCollection: (state, action: PayloadAction<{ id: string; updates: Partial<Collection> }>) => {
      const collection = state.collections.find(c => c.id === action.payload.id);
      if (collection) {
        Object.assign(collection, action.payload.updates, { updatedAt: new Date().toISOString() });
      }
    },
    deleteCollection: (state, action: PayloadAction<string>) => {
      state.collections = state.collections.filter(c => c.id !== action.payload);
    },
    // Achievement management
    unlockAchievement: (state, action: PayloadAction<Achievement>) => {
      const exists = state.achievements.some(a => a.id === action.payload.id);
      if (!exists) {
        state.achievements.push(action.payload);
        if (state.profile) {
          state.profile.achievements.push(action.payload);
        }
      }
    },
    // Social features
    addComment: (state, action: PayloadAction<{ summaryId: string; comment: Comment }>) => {
      const { summaryId, comment } = action.payload;
      if (!state.socialFeatures[summaryId]) {
        state.socialFeatures[summaryId] = {
          comments: [],
          likes: [],
          shares: [],
          bookmarks: [],
        };
      }
      state.socialFeatures[summaryId].comments.push(comment);
    },
    likeSummary: (state, action: PayloadAction<{ summaryId: string; like: Like }>) => {
      const { summaryId, like } = action.payload;
      if (!state.socialFeatures[summaryId]) {
        state.socialFeatures[summaryId] = {
          comments: [],
          likes: [],
          shares: [],
          bookmarks: [],
        };
      }
      state.socialFeatures[summaryId].likes.push(like);
    },
    bookmarkSummary: (state, action: PayloadAction<{ summaryId: string; bookmark: Bookmark }>) => {
      const { summaryId, bookmark } = action.payload;
      if (!state.socialFeatures[summaryId]) {
        state.socialFeatures[summaryId] = {
          comments: [],
          likes: [],
          shares: [],
          bookmarks: [],
        };
      }
      state.socialFeatures[summaryId].bookmarks.push(bookmark);
    },
    // Statistics
    updateStatistics: (state, action: PayloadAction<Partial<UserState['statistics']>>) => {
      state.statistics = { ...state.statistics, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.profile = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.profile = null;
        state.currentSession = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(updateUserPreferences.fulfilled, (state, action) => {
        if (state.profile) {
          state.profile.preferences = { ...state.profile.preferences, ...action.payload };
        }
        state.preferences = { ...state.preferences, ...action.payload };
      });
  },
});

export const {
  setLoading,
  setError,
  clearError,
  addInterest,
  adjustInterest,
  removeInterest,
  startReadingSession,
  endReadingSession,
  addArticleToSession,
  createCollection,
  updateCollection,
  deleteCollection,
  unlockAchievement,
  addComment,
  likeSummary,
  bookmarkSummary,
  updateStatistics,
} = userSlice.actions;

export default userSlice.reducer;