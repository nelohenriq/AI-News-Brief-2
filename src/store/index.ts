import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import { combineReducers } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import storage from 'redux-persist/lib/storage';

// Import slices
import newsSlice from './slices/newsSlice';
import userSlice from './slices/userSlice';
import settingsSlice from './slices/settingsSlice';
import uiSlice from './slices/uiSlice';
import analyticsSlice from './slices/analyticsSlice';

// Import sagas
import rootSaga from './sagas/rootSaga';

// Create saga middleware
const sagaMiddleware = createSagaMiddleware();

// Redux Persist configuration
const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['user', 'settings', 'analytics'], // Only persist these slices
  blacklist: ['news', 'ui'], // Don't persist these slices
};

// Combine reducers
const rootReducer = combineReducers({
  news: newsSlice,
  user: userSlice,
  settings: settingsSlice,
  ui: uiSlice,
  analytics: analyticsSlice,
});

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
      thunk: false, // We're using sagas instead of thunks
    }).concat(sagaMiddleware),
  devTools: process.env.NODE_ENV !== 'production',
});

// Run saga middleware
sagaMiddleware.run(rootSaga);

// Create persistor
export const persistor = persistStore(store);

// Type definitions
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Export store for use in components
export default store;