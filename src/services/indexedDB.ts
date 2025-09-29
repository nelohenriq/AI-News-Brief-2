import { Summary, UserProfile, ReadingSession, Collection, Achievement } from '@/types';

export interface DBConfig {
  name: string;
  version: number;
  stores: {
    [key: string]: {
      keyPath?: string;
      autoIncrement?: boolean;
      indices?: { [indexName: string]: { keyPath: string; unique?: boolean } };
    };
  };
}

const DB_CONFIG: DBConfig = {
  name: 'AINewsBriefDB',
  version: 1,
  stores: {
    summaries: {
      keyPath: 'id',
      indices: {
        topicId: { keyPath: 'topicId' },
        generatedAt: { keyPath: 'generatedAt' },
        tags: { keyPath: 'tags' },
        sentiment: { keyPath: 'sentiment' },
      },
    },
    userProfile: {
      keyPath: 'id',
    },
    readingSessions: {
      keyPath: 'id',
      indices: {
        startTime: { keyPath: 'startTime' },
        userId: { keyPath: 'userId' },
      },
    },
    collections: {
      keyPath: 'id',
      indices: {
        userId: { keyPath: 'userId' },
        createdAt: { keyPath: 'createdAt' },
      },
    },
    achievements: {
      keyPath: 'id',
      indices: {
        userId: { keyPath: 'userId' },
        category: { keyPath: 'category' },
        unlockedAt: { keyPath: 'unlockedAt' },
      },
    },
    interests: {
      keyPath: 'tag',
    },
    settings: {
      keyPath: 'key',
    },
    cache: {
      keyPath: 'key',
      indices: {
        timestamp: { keyPath: 'timestamp' },
      },
    },
  },
};

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private dbPromise: Promise<IDBDatabase> | null = null;

  async init(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }

    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = this.openDB();
    this.db = await this.dbPromise;

    return this.db;
  }

  private async openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_CONFIG.name, DB_CONFIG.version);

      request.onerror = () => {
        console.error('IndexedDB error:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        console.log('IndexedDB opened successfully');
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        this.createObjectStores(db);
      };
    });
  }

  private createObjectStores(db: IDBDatabase) {
    Object.entries(DB_CONFIG.stores).forEach(([storeName, config]) => {
      if (!db.objectStoreNames.contains(storeName)) {
        const store = db.createObjectStore(storeName, {
          keyPath: config.keyPath,
          autoIncrement: config.autoIncrement,
        });

        if (config.indices) {
          Object.entries(config.indices).forEach(([indexName, indexConfig]) => {
            store.createIndex(indexName, indexConfig.keyPath, { unique: indexConfig.unique });
          });
        }
      }
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getById<T>(storeName: string, id: string): Promise<T | undefined> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getByIndex<T>(storeName: string, indexName: string, value: any): Promise<T[]> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const index = store.index(indexName);

    return new Promise((resolve, reject) => {
      const request = index.getAll(value);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async add<T>(storeName: string, item: T): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.add(item);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async addMany<T>(storeName: string, items: T[]): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      let completed = 0;
      const total = items.length;

      if (total === 0) {
        resolve();
        return;
      }

      items.forEach(item => {
        const request = store.add(item);
        request.onsuccess = () => {
          completed++;
          if (completed === total) {
            resolve();
          }
        };
        request.onerror = () => reject(request.error);
      });
    });
  }

  async update<T>(storeName: string, item: T): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.put(item);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName: string, id: string): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(storeName: string): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async count(storeName: string): Promise<number> {
    const db = await this.init();
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);

    return new Promise((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Specific methods for common operations
  async saveSummaries(summaries: Summary[]): Promise<void> {
    await this.addMany('summaries', summaries);
  }

  async getSummariesByTopic(topicId: string): Promise<Summary[]> {
    return this.getByIndex('summaries', 'topicId', topicId);
  }

  async getSummariesByDateRange(startDate: string, endDate: string): Promise<Summary[]> {
    const allSummaries = await this.getAll<Summary>('summaries');
    return allSummaries.filter(s => {
      const summaryDate = s.generatedAt;
      return summaryDate >= startDate && summaryDate <= endDate;
    });
  }

  async saveUserProfile(profile: UserProfile): Promise<void> {
    await this.update('userProfile', profile);
  }

  async getUserProfile(): Promise<UserProfile | undefined> {
    const profiles = await this.getAll<UserProfile>('userProfile');
    return profiles[0]; // Assuming single user for now
  }

  async saveReadingSession(session: ReadingSession): Promise<void> {
    await this.add('readingSessions', session);
  }

  async getReadingSessions(userId?: string): Promise<ReadingSession[]> {
    if (userId) {
      return this.getByIndex('readingSessions', 'userId', userId);
    }
    return this.getAll<ReadingSession>('readingSessions');
  }

  async saveCollection(collection: Collection): Promise<void> {
    await this.update('collections', collection);
  }

  async getUserCollections(userId: string): Promise<Collection[]> {
    return this.getByIndex('collections', 'userId', userId);
  }

  async saveAchievement(achievement: Achievement): Promise<void> {
    await this.add('achievements', achievement);
  }

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return this.getByIndex('achievements', 'userId', userId);
  }

  async saveInterests(interests: { [tag: string]: { score: number; lastInteraction: number } }): Promise<void> {
    await this.clear('interests');
    const interestEntries = Object.entries(interests).map(([tag, data]) => ({
      tag,
      ...data,
    }));
    await this.addMany('interests', interestEntries);
  }

  async getInterests(): Promise<{ [tag: string]: { score: number; lastInteraction: number } }> {
    const interests = await this.getAll<{ tag: string; score: number; lastInteraction: number }>('interests');
    return interests.reduce((acc, item) => {
      const { tag, ...data } = item;
      acc[tag] = data;
      return acc;
    }, {} as { [tag: string]: { score: number; lastInteraction: number } });
  }

  async saveSettings(settings: { key: string; value: any }[]): Promise<void> {
    await this.clear('settings');
    await this.addMany('settings', settings);
  }

  async getSettings(): Promise<{ [key: string]: any }> {
    const settings = await this.getAll<{ key: string; value: any }>('settings');
    return settings.reduce((acc, item) => {
      acc[item.key] = item.value;
      return acc;
    }, {} as { [key: string]: any });
  }

  async cacheData(key: string, data: any, ttl?: number): Promise<void> {
    const cacheEntry = {
      key,
      data,
      timestamp: Date.now(),
      ttl,
    };
    await this.update('cache', cacheEntry);
  }

  async getCachedData(key: string): Promise<any | null> {
    const entry = await this.getById<{ key: string; data: any; timestamp: number; ttl?: number }>('cache', key);
    if (!entry) return null;

    if (entry.ttl && Date.now() - entry.timestamp > entry.ttl) {
      await this.delete('cache', key);
      return null;
    }

    return entry.data;
  }

  async clearExpiredCache(): Promise<void> {
    const cacheEntries = await this.getAll<{ key: string; data: any; timestamp: number; ttl?: number }>('cache');
    const now = Date.now();

    for (const entry of cacheEntries) {
      if (entry.ttl && now - entry.timestamp > entry.ttl) {
        await this.delete('cache', entry.key);
      }
    }
  }

  async exportData(): Promise<string> {
    const data = {
      summaries: await this.getAll('summaries'),
      userProfile: await this.getAll('userProfile'),
      readingSessions: await this.getAll('readingSessions'),
      collections: await this.getAll('collections'),
      achievements: await this.getAll('achievements'),
      interests: await this.getAll('interests'),
      settings: await this.getAll('settings'),
      exportedAt: new Date().toISOString(),
    };

    return JSON.stringify(data, null, 2);
  }

  async importData(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);

      if (data.summaries) await this.addMany('summaries', data.summaries);
      if (data.userProfile) await this.addMany('userProfile', data.userProfile);
      if (data.readingSessions) await this.addMany('readingSessions', data.readingSessions);
      if (data.collections) await this.addMany('collections', data.collections);
      if (data.achievements) await this.addMany('achievements', data.achievements);
      if (data.interests) await this.addMany('interests', data.interests);
      if (data.settings) await this.addMany('settings', data.settings);

      console.log('Data imported successfully');
    } catch (error) {
      console.error('Failed to import data:', error);
      throw new Error('Invalid import data format');
    }
  }

  async clearAllData(): Promise<void> {
    const db = await this.init();
    const storeNames = Array.from(db.objectStoreNames);

    for (const storeName of storeNames) {
      await this.clear(storeName);
    }
  }

  async getStorageStats(): Promise<{
    summaries: number;
    readingSessions: number;
    collections: number;
    achievements: number;
    totalSize: string;
  }> {
    const summaries = await this.count('summaries');
    const readingSessions = await this.count('readingSessions');
    const collections = await this.count('collections');
    const achievements = await this.count('achievements');

    // Estimate size (rough calculation)
    const avgSummarySize = 2000; // bytes
    const avgSessionSize = 500; // bytes
    const avgCollectionSize = 300; // bytes
    const avgAchievementSize = 200; // bytes

    const totalSize = (
      summaries * avgSummarySize +
      readingSessions * avgSessionSize +
      collections * avgCollectionSize +
      achievements * avgAchievementSize
    );

    return {
      summaries,
      readingSessions,
      collections,
      achievements,
      totalSize: `${(totalSize / 1024 / 1024).toFixed(2)} MB`,
    };
  }
}

// Create singleton instance
export const indexedDBService = new IndexedDBService();

// Initialize on module load
indexedDBService.init().catch(console.error);

export default indexedDBService;