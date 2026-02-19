import type { FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

export function getAuthForApp(app: FirebaseApp) {
  return getAuth(app);
}
