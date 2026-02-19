import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getReactNativePersistence } from '@firebase/auth';
import type { FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, setPersistence } from 'firebase/auth';

export function getAuthForApp(app: FirebaseApp) {
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch {
    const auth = getAuth(app);
    try {
      void setPersistence(auth, getReactNativePersistence(ReactNativeAsyncStorage));
    } catch {
      // ignore
    }
    return auth;
  }
}
