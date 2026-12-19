import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStore } from './kv';

export const asyncStorageStore: KeyValueStore = {
  getItem(key) {
    return AsyncStorage.getItem(key);
  },
  setItem(key, value) {
    return AsyncStorage.setItem(key, value);
  },
  removeItem(key) {
    return AsyncStorage.removeItem(key);
  },
};
