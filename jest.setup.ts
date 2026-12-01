// Official AsyncStorage mock: persisted stores (zustand persist) work in tests, in memory.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
