jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
  getAllKeys: jest.fn(),
  clear: jest.fn(),
}))

jest.mock('./src/log/logcatSink')

// Reanimated's worklets load a native module Jest does not have.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))

// An icon whose font reads as not loaded loads it and re-renders after the test has moved on.
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), isLoaded: () => true }))
