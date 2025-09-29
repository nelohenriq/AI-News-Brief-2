import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { NewsCluster, Summary, RssArticle } from '@/types';

// Enhanced types for Redux state
export interface NewsState {
  clusters: NewsCluster[];
  summaries: Summary[];
  filteredSummaries: Summary[];
  searchResults: Summary[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
  hasNewContent: boolean;
  realTimeEnabled: boolean;
  selectedTopics: string[];
  activeFilters: NewsFilters;
}

export interface NewsFilters {
  sentiment?: 'Positive' | 'Negative' | 'Neutral';
  sources?: string[];
  dateRange?: { start: string; end: string };
  tags?: string[];
  minScore?: number;
}

// Async thunks for API calls
export const fetchNewsClusters = createAsyncThunk(
  'news/fetchClusters',
  async (_, { rejectWithValue }) => {
    try {
      // This will be replaced with actual API call
      const { newsClusters } = await import('@/data/newsSources');
      return newsClusters;
    } catch (error) {
      return rejectWithValue('Failed to fetch news clusters');
    }
  }
);

export const generateSummaries = createAsyncThunk(
  'news/generateSummaries',
  async (clusters: NewsCluster[], { getState, rejectWithValue }) => {
    try {
      const state = getState() as { settings: { provider: string; ollamaUrl: string; ollamaModel: string } };
      const { settings } = state;

      if (settings.provider === 'ollama') {
        const { ollamaService } = await import('@/services/ai/ollamaService');
        return await ollamaService.summarizeNewsClusters(clusters, settings.ollamaUrl, settings.ollamaModel);
      } else {
        const { geminiService } = await import('@/services/ai/geminiService');
        return await geminiService.summarizeNewsClusters(clusters);
      }
    } catch (error) {
      return rejectWithValue('Failed to generate summaries');
    }
  }
);

const initialState: NewsState = {
  clusters: [],
  summaries: [],
  filteredSummaries: [],
  searchResults: [],
  isLoading: false,
  error: null,
  lastUpdated: null,
  hasNewContent: false,
  realTimeEnabled: false,
  selectedTopics: [],
  activeFilters: {},
};

const newsSlice = createSlice({
  name: 'news',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    addSummaries: (state, action: PayloadAction<Summary[]>) => {
      state.summaries.unshift(...action.payload);
      state.lastUpdated = new Date().toISOString();
      state.hasNewContent = true;
    },
    updateSummary: (state, action: PayloadAction<Summary>) => {
      const index = state.summaries.findIndex(s => s.id === action.payload.id);
      if (index !== -1) {
        state.summaries[index] = action.payload;
      }
    },
    deleteSummary: (state, action: PayloadAction<string>) => {
      state.summaries = state.summaries.filter(s => s.id !== action.payload);
    },
    setRealTimeEnabled: (state, action: PayloadAction<boolean>) => {
      state.realTimeEnabled = action.payload;
    },
    markContentAsRead: (state) => {
      state.hasNewContent = false;
    },
    setSelectedTopics: (state, action: PayloadAction<string[]>) => {
      state.selectedTopics = action.payload;
    },
    setActiveFilters: (state, action: PayloadAction<Partial<NewsFilters>>) => {
      state.activeFilters = { ...state.activeFilters, ...action.payload };
    },
    clearFilters: (state) => {
      state.activeFilters = {};
    },
    applyFilters: (state) => {
      let filtered = [...state.summaries];

      if (state.activeFilters.sentiment) {
        filtered = filtered.filter(s => s.sentiment === state.activeFilters.sentiment);
      }

      if (state.activeFilters.sources && state.activeFilters.sources.length > 0) {
        filtered = filtered.filter(s => state.activeFilters.sources!.includes(s.topicId));
      }

      if (state.activeFilters.tags && state.activeFilters.tags.length > 0) {
        filtered = filtered.filter(s =>
          state.activeFilters.tags!.some(tag => s.tags.includes(tag))
        );
      }

      if (state.activeFilters.dateRange) {
        const { start, end } = state.activeFilters.dateRange;
        filtered = filtered.filter(s => {
          const summaryDate = new Date(s.generatedAt);
          return summaryDate >= new Date(start) && summaryDate <= new Date(end);
        });
      }

      state.filteredSummaries = filtered;
    },
    searchSummaries: (state, action: PayloadAction<string>) => {
      const query = action.payload.toLowerCase();
      if (!query) {
        state.searchResults = [];
        return;
      }

      state.searchResults = state.summaries.filter(s =>
        s.title.toLowerCase().includes(query) ||
        s.summary.toLowerCase().includes(query) ||
        s.tags.some(tag => tag.toLowerCase().includes(query))
      );
    },
    clearSearch: (state) => {
      state.searchResults = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNewsClusters.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNewsClusters.fulfilled, (state, action) => {
        state.isLoading = false;
        state.clusters = action.payload;
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchNewsClusters.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(generateSummaries.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(generateSummaries.fulfilled, (state, action) => {
        state.isLoading = false;
        state.summaries.unshift(...action.payload);
        state.lastUpdated = new Date().toISOString();
        state.hasNewContent = true;
      })
      .addCase(generateSummaries.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setLoading,
  setError,
  addSummaries,
  updateSummary,
  deleteSummary,
  setRealTimeEnabled,
  markContentAsRead,
  setSelectedTopics,
  setActiveFilters,
  clearFilters,
  applyFilters,
  searchSummaries,
  clearSearch,
} = newsSlice.actions;

export default newsSlice.reducer;