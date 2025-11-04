/**
 * Database Service for storing tag data
 * Uses AsyncStorage for persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TagData {
  id: string;
  tagId: string;
  timestamp: number;
  measurementConfig?: any;
  measurementStatus?: any;
  temperatureData?: any;
  eventData?: any;
  version?: any;
}

const STORAGE_KEY = '@TLogger:tags';
const MAX_HISTORY = 100;

export class DatabaseService {
  /**
   * Save tag data
   */
  async saveTagData(tagData: TagData): Promise<void> {
    try {
      const existing = await this.getAllTagData();
      const updated = [tagData, ...existing].slice(0, MAX_HISTORY);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Failed to save tag data:', error);
      throw error;
    }
  }

  /**
   * Get all tag data
   */
  async getAllTagData(): Promise<TagData[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get tag data:', error);
      return [];
    }
  }

  /**
   * Get tag data by ID
   */
  async getTagDataById(id: string): Promise<TagData | null> {
    try {
      const all = await this.getAllTagData();
      return all.find((item) => item.id === id) || null;
    } catch (error) {
      console.error('Failed to get tag data by ID:', error);
      return null;
    }
  }

  /**
   * Delete tag data
   */
  async deleteTagData(id: string): Promise<void> {
    try {
      const all = await this.getAllTagData();
      const filtered = all.filter((item) => item.id !== id);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to delete tag data:', error);
      throw error;
    }
  }

  /**
   * Clear all tag data
   */
  async clearAllTagData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear tag data:', error);
      throw error;
    }
  }
}
