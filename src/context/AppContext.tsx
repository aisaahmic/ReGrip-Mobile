import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { addDoc, collection, doc, getDocs, getDoc, query, serverTimestamp, setDoc, where } from 'firebase/firestore';

import { seed, type ExerciseType } from '../config';
import { auth, db } from '../firebase';

export interface UserProfile {
  name: string;
  email: string;
  birthDate: string;
  gender: string;
  weight: number;
  height: number;
  dominantHand: string;
  injuredHand: string;
  injuryDate: string;
  injuryType: string;
}

export interface ExerciseRecord {
  id: string;
  date: string;
  type: ExerciseType;
  completed: boolean;
}

export interface GripStrengthRecord {
  id: string;
  date: string;
  strength: number;
  createdAt?: number; // Timestamp in milliseconds
}

export interface WeekProgress {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
}

interface AppContextType {
  isInitializing: boolean;
  isLoggedIn: boolean;
  hasCompletedOnboarding: boolean;
  hasConnectedDevice: boolean;
  authUid: string | null;
  userProfile: UserProfile | null;
  weekProgress: WeekProgress;
  exerciseRecords: ExerciseRecord[];
  gripStrengthRecords: GripStrengthRecord[];
  currentGripStrength: number;
  language: string;
  tempUserData: { name: string; email: string } | null;

  login: (name: string, email: string, password: string, uid?: string) => void;
  logout: () => void;
  completeOnboarding: (profile: UserProfile) => void;
  connectDevice: () => void;
  skipDeviceConnection: () => void;
  disconnectDevice: () => void;
  markDayComplete: (day: keyof WeekProgress) => void;
  addExerciseRecord: (type: ExerciseRecord['type']) => void;
  addGripStrengthRecord: (strength: number) => void;
  setLanguage: (lang: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const defaultWeekProgress: WeekProgress = {
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false,
  saturday: false,
  sunday: false,
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [hasConnectedDevice, setHasConnectedDevice] = useState(false);
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [language, setLanguageState] = useState('english');

  const setLanguage = (lang: string) => {
    setLanguageState(lang);
    void AsyncStorage.setItem('regrip_language', lang);
  };
  const [tempUserData, setTempUserData] = useState<{ name: string; email: string } | null>(null);
  const [weekProgress, setWeekProgress] = useState<WeekProgress>(defaultWeekProgress);
  const [exerciseRecords, setExerciseRecords] = useState<ExerciseRecord[]>([]);
  const [gripStrengthRecords, setGripStrengthRecords] = useState<GripStrengthRecord[]>(seed.gripStrengthRecords);
  const [currentGripStrength, setCurrentGripStrength] = useState(seed.currentGripStrength);

  useEffect(() => {
    let deviceHydrated = false;
    let authHydrated = false;

    const maybeFinishInit = () => {
      if (deviceHydrated && authHydrated) {
        setIsInitializing(false);
      }
    };

    void AsyncStorage.getItem('regrip_hasConnectedDevice')
      .then((v) => {
        if (v === '1') setHasConnectedDevice(true);
      })
      .finally(() => {
        deviceHydrated = true;
        maybeFinishInit();
      });

    // Load saved language preference
    void AsyncStorage.getItem('regrip_language')
      .then((savedLang) => {
        if (savedLang === 'bosnian' || savedLang === 'english') {
          setLanguageState(savedLang);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setIsLoggedIn(false);
        setAuthUid(null);
        setTempUserData(null);
        setUserProfile(null);
        setHasCompletedOnboarding(false);
        authHydrated = true;
        maybeFinishInit();
        return;
      }

      setIsLoggedIn(true);
      setAuthUid(user.uid);
      setTempUserData({
        name: user.displayName ?? '',
        email: user.email ?? '',
      });

      void (async () => {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          
          if (!snap.exists()) {
            setUserProfile(null);
            setHasCompletedOnboarding(false);
            return;
          }

          const data = snap.data() as any;
          const onboardingCompleted = Boolean(data?.onboardingCompleted);
          setHasCompletedOnboarding(onboardingCompleted);

          if (!onboardingCompleted) {
            setUserProfile(null);
            return;
          }

          setUserProfile({
            name: typeof data?.name === 'string' ? data.name : '',
            email: typeof data?.email === 'string' ? data.email : '',
            birthDate: typeof data?.birthDate === 'string' ? data.birthDate : '',
            gender: typeof data?.gender === 'string' ? data.gender : '',
            weight: typeof data?.weight === 'number' ? data.weight : Number(data?.weight ?? 0),
            height: typeof data?.height === 'number' ? data.height : Number(data?.height ?? 0),
            dominantHand: typeof data?.dominantHand === 'string' ? data.dominantHand : '',
            injuredHand: typeof data?.injuredHand === 'string' ? data.injuredHand : '',
            injuryDate: typeof data?.injuryDate === 'string' ? data.injuryDate : '',
            injuryType: typeof data?.injuryType === 'string' ? data.injuryType : '',
          });

          // Fetch exercise records
          const exerciseQuery = query(
            collection(db, 'exerciseRecords'),
            where('userId', '==', user.uid)
          );
          const exerciseSnap = await getDocs(exerciseQuery);
          const exercises: ExerciseRecord[] = exerciseSnap.docs.map((doc) => {
            const d = doc.data();
            return {
              id: doc.id,
              date: d.date ?? '',
              type: d.type ?? 'daily',
              completed: d.completed ?? true,
            };
          });
          setExerciseRecords(exercises);

          // Calculate week progress from exercise records
          const now = new Date();
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
          startOfWeek.setHours(0, 0, 0, 0);
          
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 7);

          const weekProgress: WeekProgress = {
            sunday: false,
            monday: false,
            tuesday: false,
            wednesday: false,
            thursday: false,
            friday: false,
            saturday: false,
          };

          exercises.forEach((record) => {
            const recordDate = new Date(record.date);
            if (recordDate >= startOfWeek && recordDate < endOfWeek && record.completed) {
              const dayOfWeek = recordDate.getDay();
              const days: (keyof WeekProgress)[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
              weekProgress[days[dayOfWeek]] = true;
            }
          });

          setWeekProgress(weekProgress);

          // Fetch grip strength records
          const gripQuery = query(
            collection(db, 'gripRecords'),
            where('userId', '==', user.uid)
          );
          const gripSnap = await getDocs(gripQuery);
          const gripRecords: GripStrengthRecord[] = gripSnap.docs.map((doc) => {
            const d = doc.data();
            
            // Handle Firestore Timestamp conversion
            let timestamp = Date.now();
            if (d.createdAt) {
              if (typeof d.createdAt.toMillis === 'function') {
                timestamp = d.createdAt.toMillis();
              } else if (d.createdAt.seconds !== undefined) {
                // Firestore Timestamp has seconds and nanoseconds
                timestamp = d.createdAt.seconds * 1000 + (d.createdAt.nanoseconds || 0) / 1000000;
              }
            }
            
            return {
              id: doc.id,
              date: d.date ?? '',
              strength: d.strength ?? 0,
              createdAt: timestamp,
            };
          });
          setGripStrengthRecords(gripRecords);

          // Set current grip strength to the latest record
          if (gripRecords.length > 0) {
            // Sort by createdAt timestamp descending (most recent first)
            const sorted = [...gripRecords].sort((a, b) => {
              const timeA = a.createdAt ?? 0;
              const timeB = b.createdAt ?? 0;
              return timeB - timeA; // Descending order
            });
            setCurrentGripStrength(sorted[0].strength);
          }
        } catch (error) {
          console.error('[AppContext] Error fetching user data:', error);
          setUserProfile(null);
          setHasCompletedOnboarding(false);
        } finally {
          authHydrated = true;
          setTimeout(() => maybeFinishInit(), 0);
        }
      })();
    });

    return unsubscribe;
  }, []);

  const login = (name: string, email: string, password: string, uid?: string) => {
    void password;
    setTempUserData({ name, email });
    setAuthUid(uid ?? auth.currentUser?.uid ?? null);
    setIsLoggedIn(true);
  };

  const logout = () => {
    try {
      void signOut(auth);
    } catch {
      // ignore
    }
    void AsyncStorage.removeItem('regrip_hasConnectedDevice');
    setIsLoggedIn(false);
    setHasCompletedOnboarding(false);
    setHasConnectedDevice(false);
    setAuthUid(null);
    setUserProfile(null);
    setTempUserData(null);
    setWeekProgress(defaultWeekProgress);
    setExerciseRecords([]);
    setGripStrengthRecords(seed.gripStrengthRecords);
    setCurrentGripStrength(seed.currentGripStrength);
    setLanguage('english');
  };

  const completeOnboarding = (profile: UserProfile) => {
    setUserProfile(profile);
    setHasCompletedOnboarding(true);

    const uid = authUid ?? auth.currentUser?.uid;
    if (uid) {
      void setDoc(
        doc(db, 'users', uid),
        {
          ...profile,
          onboardingCompleted: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => {
        // ignore
      });
    }
  };

  const connectDevice = () => {
    void AsyncStorage.setItem('regrip_hasConnectedDevice', '1');
    setHasConnectedDevice(true);
  };

  const skipDeviceConnection = () => {
    void AsyncStorage.setItem('regrip_hasConnectedDevice', '1');
    setHasConnectedDevice(true);
  };

  const disconnectDevice = () => {
    void AsyncStorage.removeItem('regrip_hasConnectedDevice');
    setHasConnectedDevice(false);
  };

  const markDayComplete = (day: keyof WeekProgress) => {
    setWeekProgress((prev) => ({ ...prev, [day]: true }));
  };

  const addExerciseRecord = (type: ExerciseRecord['type']) => {
    const newRecord: ExerciseRecord = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0] ?? '',
      type,
      completed: true,
    };

    setExerciseRecords((prev) => [...prev, newRecord]);

    const days: (keyof WeekProgress)[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = days[new Date().getDay()];
    markDayComplete(today);

    const uid = authUid ?? auth.currentUser?.uid;
    if (uid) {
      void addDoc(collection(db, 'exerciseRecords'), {
        userId: uid,
        date: newRecord.date,
        type: newRecord.type,
        completed: newRecord.completed,
        createdAt: serverTimestamp(),
      }).catch((error) => {
        console.error('[AppContext] Error saving exercise record:', error);
      });
    }
  };

  const addGripStrengthRecord = (strength: number) => {
    const now = Date.now();
    const newRecord: GripStrengthRecord = {
      id: now.toString(),
      date: new Date().toISOString().split('T')[0] ?? '',
      strength,
      createdAt: now,
    };

    setGripStrengthRecords((prev) => [...prev, newRecord]);
    setCurrentGripStrength(strength);

    const uid = authUid ?? auth.currentUser?.uid;
    if (uid) {
      void addDoc(collection(db, 'gripRecords'), {
        userId: uid,
        date: newRecord.date,
        strength: newRecord.strength,
        createdAt: serverTimestamp(),
      }).catch((error) => {
        console.error('[AppContext] Error saving grip strength record:', error);
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        isInitializing,
        isLoggedIn,
        hasCompletedOnboarding,
        hasConnectedDevice,
        authUid,
        userProfile,
        weekProgress,
        exerciseRecords,
        gripStrengthRecords,
        currentGripStrength,
        language,
        tempUserData,
        login,
        logout,
        completeOnboarding,
        connectDevice,
        skipDeviceConnection,
        disconnectDevice,
        markDayComplete,
        addExerciseRecord,
        addGripStrengthRecord,
        setLanguage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
