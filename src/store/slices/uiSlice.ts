import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UIState {
  activeTab: string;
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'auto';
  language: string;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  loadingStates: { [key: string]: boolean };
  modals: { [key: string]: boolean };
  notifications: Notification[];
  searchQuery: string;
  filtersVisible: boolean;
  comparisonMode: boolean;
  comparingSummaries: string[];
  layout: 'grid' | 'list' | 'masonry' | 'timeline';
  itemsPerPage: number;
  currentPage: number;
  sortBy: 'date' | 'relevance' | 'popularity' | 'sentiment';
  sortOrder: 'asc' | 'desc';
  animationsEnabled: boolean;
  highContrast: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  readingProgress: { [summaryId: string]: number };
  scrollPosition: { [key: string]: number };
  lastVisitedTab: string;
  breadcrumbs: Breadcrumb[];
  contextMenu: {
    visible: boolean;
    x: number;
    y: number;
    items: ContextMenuItem[];
  };
  tooltips: { [key: string]: boolean };
  onboarding: {
    currentStep: number;
    totalSteps: number;
    completed: boolean;
    skipped: boolean;
  };
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actions?: NotificationAction[];
  autoHide?: boolean;
  duration?: number;
}

export interface NotificationAction {
  label: string;
  action: string;
  primary?: boolean;
}

export interface Breadcrumb {
  label: string;
  path?: string;
  active?: boolean;
}

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  action: string;
  disabled?: boolean;
  separator?: boolean;
}

const initialState: UIState = {
  activeTab: 'for-you',
  sidebarOpen: false,
  theme: 'dark',
  language: 'en',
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  loadingStates: {},
  modals: {},
  notifications: [],
  searchQuery: '',
  filtersVisible: false,
  comparisonMode: false,
  comparingSummaries: [],
  layout: 'grid',
  itemsPerPage: 12,
  currentPage: 1,
  sortBy: 'date',
  sortOrder: 'desc',
  animationsEnabled: true,
  highContrast: false,
  fontSize: 'medium',
  readingProgress: {},
  scrollPosition: {},
  lastVisitedTab: 'for-you',
  breadcrumbs: [],
  contextMenu: {
    visible: false,
    x: 0,
    y: 0,
    items: [],
  },
  tooltips: {},
  onboarding: {
    currentStep: 0,
    totalSteps: 5,
    completed: false,
    skipped: false,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Tab management
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.lastVisitedTab = state.activeTab;
      state.activeTab = action.payload;
      state.breadcrumbs = [{ label: action.payload, active: true }];
    },
    // Sidebar management
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    // Theme and appearance
    setTheme: (state, action: PayloadAction<'light' | 'dark' | 'auto'>) => {
      state.theme = action.payload;
    },
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload;
    },
    setFontSize: (state, action: PayloadAction<'small' | 'medium' | 'large' | 'extra-large'>) => {
      state.fontSize = action.payload;
    },
    setAnimationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.animationsEnabled = action.payload;
    },
    setHighContrast: (state, action: PayloadAction<boolean>) => {
      state.highContrast = action.payload;
    },
    // Responsive design
    setDeviceType: (state, action: PayloadAction<{ mobile: boolean; tablet: boolean; desktop: boolean }>) => {
      state.isMobile = action.payload.mobile;
      state.isTablet = action.payload.tablet;
      state.isDesktop = action.payload.desktop;
    },
    // Loading states
    setLoadingState: (state, action: PayloadAction<{ key: string; loading: boolean }>) => {
      state.loadingStates[action.payload.key] = action.payload.loading;
    },
    // Modal management
    showModal: (state, action: PayloadAction<string>) => {
      state.modals[action.payload] = true;
    },
    hideModal: (state, action: PayloadAction<string>) => {
      state.modals[action.payload] = false;
    },
    toggleModal: (state, action: PayloadAction<string>) => {
      state.modals[action.payload] = !state.modals[action.payload];
    },
    // Notification management
    addNotification: (state, action: PayloadAction<Omit<Notification, 'id' | 'timestamp' | 'read'>>) => {
      const notification: Notification = {
        ...action.payload,
        id: `notification-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      state.notifications.unshift(notification);
    },
    markNotificationAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification) {
        notification.read = true;
      }
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(n => n.id !== action.payload);
    },
    clearAllNotifications: (state) => {
      state.notifications = [];
    },
    // Search
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    clearSearch: (state) => {
      state.searchQuery = '';
    },
    // Filters
    toggleFilters: (state) => {
      state.filtersVisible = !state.filtersVisible;
    },
    setFiltersVisible: (state, action: PayloadAction<boolean>) => {
      state.filtersVisible = action.payload;
    },
    // Comparison mode
    enterComparisonMode: (state) => {
      state.comparisonMode = true;
      state.comparingSummaries = [];
    },
    exitComparisonMode: (state) => {
      state.comparisonMode = false;
      state.comparingSummaries = [];
    },
    addToComparison: (state, action: PayloadAction<string>) => {
      if (!state.comparingSummaries.includes(action.payload)) {
        state.comparingSummaries.push(action.payload);
      }
    },
    removeFromComparison: (state, action: PayloadAction<string>) => {
      state.comparingSummaries = state.comparingSummaries.filter(id => id !== action.payload);
    },
    // Layout and pagination
    setLayout: (state, action: PayloadAction<'grid' | 'list' | 'masonry' | 'timeline'>) => {
      state.layout = action.payload;
    },
    setItemsPerPage: (state, action: PayloadAction<number>) => {
      state.itemsPerPage = action.payload;
      state.currentPage = 1; // Reset to first page when changing items per page
    },
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    // Sorting
    setSortBy: (state, action: PayloadAction<'date' | 'relevance' | 'popularity' | 'sentiment'>) => {
      state.sortBy = action.payload;
    },
    setSortOrder: (state, action: PayloadAction<'asc' | 'desc'>) => {
      state.sortOrder = action.payload;
    },
    // Reading progress
    setReadingProgress: (state, action: PayloadAction<{ summaryId: string; progress: number }>) => {
      state.readingProgress[action.payload.summaryId] = action.payload.progress;
    },
    clearReadingProgress: (state, action: PayloadAction<string>) => {
      delete state.readingProgress[action.payload];
    },
    // Scroll position
    saveScrollPosition: (state, action: PayloadAction<{ key: string; position: number }>) => {
      state.scrollPosition[action.payload.key] = action.payload.position;
    },
    // Breadcrumbs
    setBreadcrumbs: (state, action: PayloadAction<Breadcrumb[]>) => {
      state.breadcrumbs = action.payload;
    },
    addBreadcrumb: (state, action: PayloadAction<Breadcrumb>) => {
      state.breadcrumbs.push(action.payload);
    },
    // Context menu
    showContextMenu: (state, action: PayloadAction<{ x: number; y: number; items: ContextMenuItem[] }>) => {
      state.contextMenu = {
        visible: true,
        x: action.payload.x,
        y: action.payload.y,
        items: action.payload.items,
      };
    },
    hideContextMenu: (state) => {
      state.contextMenu.visible = false;
    },
    // Tooltips
    showTooltip: (state, action: PayloadAction<string>) => {
      state.tooltips[action.payload] = true;
    },
    hideTooltip: (state, action: PayloadAction<string>) => {
      state.tooltips[action.payload] = false;
    },
    // Onboarding
    setOnboardingStep: (state, action: PayloadAction<number>) => {
      state.onboarding.currentStep = action.payload;
    },
    nextOnboardingStep: (state) => {
      if (state.onboarding.currentStep < state.onboarding.totalSteps - 1) {
        state.onboarding.currentStep += 1;
      } else {
        state.onboarding.completed = true;
      }
    },
    previousOnboardingStep: (state) => {
      if (state.onboarding.currentStep > 0) {
        state.onboarding.currentStep -= 1;
      }
    },
    completeOnboarding: (state) => {
      state.onboarding.completed = true;
      state.onboarding.currentStep = state.onboarding.totalSteps;
    },
    skipOnboarding: (state) => {
      state.onboarding.skipped = true;
      state.onboarding.completed = true;
    },
    resetOnboarding: (state) => {
      state.onboarding = {
        currentStep: 0,
        totalSteps: 5,
        completed: false,
        skipped: false,
      };
    },
  },
});

export const {
  setActiveTab,
  toggleSidebar,
  setSidebarOpen,
  setTheme,
  setLanguage,
  setFontSize,
  setAnimationsEnabled,
  setHighContrast,
  setDeviceType,
  setLoadingState,
  showModal,
  hideModal,
  toggleModal,
  addNotification,
  markNotificationAsRead,
  removeNotification,
  clearAllNotifications,
  setSearchQuery,
  clearSearch,
  toggleFilters,
  setFiltersVisible,
  enterComparisonMode,
  exitComparisonMode,
  addToComparison,
  removeFromComparison,
  setLayout,
  setItemsPerPage,
  setCurrentPage,
  setSortBy,
  setSortOrder,
  setReadingProgress,
  clearReadingProgress,
  saveScrollPosition,
  setBreadcrumbs,
  addBreadcrumb,
  showContextMenu,
  hideContextMenu,
  showTooltip,
  hideTooltip,
  setOnboardingStep,
  nextOnboardingStep,
  previousOnboardingStep,
  completeOnboarding,
  skipOnboarding,
  resetOnboarding,
} = uiSlice.actions;

export default uiSlice.reducer;