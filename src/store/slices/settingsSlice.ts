import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Settings, Provider, FeatureFlag, Experiment, UserExperiment } from '@/types';

export interface SettingsState {
  settings: Settings;
  isLoading: boolean;
  error: string | null;
  featureFlags: FeatureFlag[];
  experiments: Experiment[];
  userExperiments: UserExperiment[];
  availableModels: {
    ollama: string[];
    gemini: string[];
  };
  apiStatus: {
    ollama: 'connected' | 'disconnected' | 'connecting';
    gemini: 'connected' | 'disconnected' | 'connecting';
  };
}

const initialSettings: Settings = {
  provider: 'gemini',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama2',
};

const initialState: SettingsState = {
  settings: initialSettings,
  isLoading: false,
  error: null,
  featureFlags: [
    {
      name: 'real_time_updates',
      enabled: false,
      percentage: 50,
    },
    {
      name: 'advanced_search',
      enabled: false,
      percentage: 25,
    },
    {
      name: 'social_features',
      enabled: false,
      percentage: 30,
    },
    {
      name: 'data_visualization',
      enabled: false,
      percentage: 40,
    },
    {
      name: 'ai_insights',
      enabled: false,
      percentage: 20,
    },
  ],
  experiments: [],
  userExperiments: [],
  availableModels: {
    ollama: [],
    gemini: ['gemini-2.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
  },
  apiStatus: {
    ollama: 'disconnected',
    gemini: 'connected',
  },
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    // Settings management
    updateSettings: (state, action: PayloadAction<Partial<Settings>>) => {
      state.settings = { ...state.settings, ...action.payload };
    },
    setProvider: (state, action: PayloadAction<Provider>) => {
      state.settings.provider = action.payload;
    },
    setOllamaConfig: (state, action: PayloadAction<{ url: string; model: string }>) => {
      state.settings.ollamaUrl = action.payload.url;
      state.settings.ollamaModel = action.payload.model;
    },
    // Feature flags management
    updateFeatureFlag: (state, action: PayloadAction<{ name: string; updates: Partial<FeatureFlag> }>) => {
      const flag = state.featureFlags.find(f => f.name === action.payload.name);
      if (flag) {
        Object.assign(flag, action.payload.updates);
      }
    },
    enableFeatureFlag: (state, action: PayloadAction<string>) => {
      const flag = state.featureFlags.find(f => f.name === action.payload);
      if (flag) {
        flag.enabled = true;
      }
    },
    disableFeatureFlag: (state, action: PayloadAction<string>) => {
      const flag = state.featureFlags.find(f => f.name === action.payload);
      if (flag) {
        flag.enabled = false;
      }
    },
    // Experiment management
    enrollInExperiment: (state, action: PayloadAction<{ experimentId: string; variantId: string }>) => {
      const { experimentId, variantId } = action.payload;
      const existingEnrollment = state.userExperiments.find(ue => ue.experimentId === experimentId);

      if (existingEnrollment) {
        existingEnrollment.variantId = variantId;
      } else {
        state.userExperiments.push({
          userId: 'current-user', // TODO: This should come from auth state when available
          experimentId,
          variantId,
          enrolledAt: new Date().toISOString(),
        });
      }
    },
    leaveExperiment: (state, action: PayloadAction<string>) => {
      state.userExperiments = state.userExperiments.filter(ue => ue.experimentId !== action.payload);
    },
    // Model management
    updateAvailableModels: (state, action: PayloadAction<{ provider: 'ollama' | 'gemini'; models: string[] }>) => {
      state.availableModels[action.payload.provider] = action.payload.models;
    },
    addModel: (state, action: PayloadAction<{ provider: 'ollama' | 'gemini'; model: string }>) => {
      const { provider, model } = action.payload;
      if (!state.availableModels[provider].includes(model)) {
        state.availableModels[provider].push(model);
      }
    },
    removeModel: (state, action: PayloadAction<{ provider: 'ollama' | 'gemini'; model: string }>) => {
      const { provider, model } = action.payload;
      state.availableModels[provider] = state.availableModels[provider].filter(m => m !== model);
    },
    // API status management
    setApiStatus: (state, action: PayloadAction<{ provider: 'ollama' | 'gemini'; status: 'connected' | 'disconnected' | 'connecting' }>) => {
      state.apiStatus[action.payload.provider] = action.payload.status;
    },
    testOllamaConnection: (state) => {
      state.apiStatus.ollama = 'connecting';
    },
    testOllamaConnectionSuccess: (state, action: PayloadAction<string[]>) => {
      state.apiStatus.ollama = 'connected';
      state.availableModels.ollama = action.payload;
    },
    testOllamaConnectionFailure: (state) => {
      state.apiStatus.ollama = 'disconnected';
    },
    // Reset settings
    resetSettings: (state) => {
      state.settings = initialSettings;
    },
    // Import/Export settings
    exportSettings: (state) => {
      // Export logic should be handled in components using useSelector
      // This reducer can be used to set a flag or prepare for export if needed
      // For now, we'll keep it simple as a state mutation trigger
    },
    importSettings: (state, action: PayloadAction<string>) => {
      try {
        const imported = JSON.parse(action.payload);
        if (imported.settings) {
          state.settings = { ...state.settings, ...imported.settings };
        }
        if (imported.featureFlags) {
          state.featureFlags = imported.featureFlags;
        }
      } catch (error) {
        state.error = 'Failed to import settings: Invalid format';
      }
    },
  },
});

export const {
  setLoading,
  setError,
  updateSettings,
  setProvider,
  setOllamaConfig,
  updateFeatureFlag,
  enableFeatureFlag,
  disableFeatureFlag,
  enrollInExperiment,
  leaveExperiment,
  updateAvailableModels,
  addModel,
  removeModel,
  setApiStatus,
  testOllamaConnection,
  testOllamaConnectionSuccess,
  testOllamaConnectionFailure,
  resetSettings,
  exportSettings,
  importSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;