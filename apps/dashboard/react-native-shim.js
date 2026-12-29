// react-native-svg names this native-only export in its web build but never uses it there.
// Vite refuses a missing export, so give it one.
export * from 'react-native-web';
export const TurboModuleRegistry = undefined;
