import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** One storage adapter for every persisted zustand store (bookings, location, prefs). */
export const persistStorage = createJSONStorage(() => AsyncStorage);
