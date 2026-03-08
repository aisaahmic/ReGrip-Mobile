export const APP_NAME = 'ReGrip';

export const theme = {
  colors: {
    slate900: '#0f172a',
    slate800: '#1e293b',
    slate700: '#334155',
    slate600: '#475569',
    slate400: '#94a3b8',
    white: '#ffffff',
    blue600: '#2563eb',
    blue700: '#1d4ed8',
    blue400: '#60a5fa',
    blue900: '#1e3a8a',
    green400: '#4ade80',
    green500: '#22c55e',
    red400: '#f87171',
    red500: '#ef4444',
  },
  radius: {
    md: 12,
    lg: 16,
  },
  spacing: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
};

export const options = {
  languages: [
    { value: 'english', label: 'English' },
    { value: 'bosnian', label: 'Bosnian' },
  ],
  genders: [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
  ],
  hands: [
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
    { value: 'both', label: 'Both' },
  ],
  dominantHands: [
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
  ],
  injuryTypes: [
    { value: 'fracture', label: 'Fracture' },
    { value: 'sprain', label: 'Sprain' },
    { value: 'tendon-injury', label: 'Tendon Injury' },
    { value: 'nerve-damage', label: 'Nerve Damage' },
    { value: 'crush-injury', label: 'Crush Injury' },
    { value: 'other', label: 'Other' },
  ],
};

export type ExerciseType = 'daily' | 'with-equipment' | 'without-equipment';

export const exercises: Record<ExerciseType, { id: string; name: string; description: string; duration: string; reps?: string }[]> = {
  daily: [
    {
      id: '1',
      name: 'Finger Flexion',
      description: 'Slowly curl your fingers into a fist, hold for 5 seconds, then release.',
      duration: '3 sets',
      reps: '10 reps',
    },
    {
      id: '2',
      name: 'Wrist Circles',
      description: 'Rotate your wrist in clockwise and counterclockwise circles.',
      duration: '2 minutes',
    },
    {
      id: '3',
      name: 'Thumb Opposition',
      description: 'Touch your thumb to each fingertip, hold for 2 seconds each.',
      duration: '3 sets',
      reps: '5 reps per finger',
    },
    {
      id: '4',
      name: 'Grip Squeeze',
      description: 'Squeeze a soft ball or putty as hard as comfortable, hold for 5 seconds.',
      duration: '3 sets',
      reps: '10 reps',
    },
  ],
  'with-equipment': [
    {
      id: '1',
      name: 'Hand Gripper',
      description: 'Use a hand gripper tool and squeeze fully, hold for 3 seconds.',
      duration: '3 sets',
      reps: '12 reps',
    },
    {
      id: '2',
      name: 'Resistance Band Extension',
      description: 'Place band around fingers and spread them apart against resistance.',
      duration: '3 sets',
      reps: '15 reps',
    },
    {
      id: '3',
      name: 'Dumbbell Wrist Curls',
      description: 'Hold a light dumbbell and curl your wrist up and down.',
      duration: '3 sets',
      reps: '10 reps',
    },
  ],
  'without-equipment': [
    {
      id: '1',
      name: 'Finger Taps',
      description: 'Tap each finger to your thumb rapidly for improved dexterity.',
      duration: '2 minutes',
    },
    {
      id: '2',
      name: 'Prayer Stretch',
      description: 'Press palms together and lower hands until you feel a stretch.',
      duration: '3 sets',
      reps: '30 second hold',
    },
    {
      id: '3',
      name: 'Fist to Fan',
      description: 'Make a tight fist, then spread fingers wide. Repeat slowly.',
      duration: '3 sets',
      reps: '15 reps',
    },
  ],
};

export const seed = {
  gripStrengthRecords: [],
  currentGripStrength: 0,
};

export const gripMeasurement = {
  strengthMinKg: 0,
  strengthMaxKg: 100,
  durationMs: 7000,
  tickMs: 700,
  tickStep: 10,
};

export const ble = {
  serviceUuid: 'd4d61900-3739-4da1-8f5c-d973f6805c36',
  sensorCharUuid: 'd4d61901-3739-4da1-8f5c-d973f6805c36',
  tareCharUuid: 'd4d61902-3739-4da1-8f5c-d973f6805c36',
  calibrationCharUuid: 'd4d61903-3739-4da1-8f5c-d973f6805c36',

  deviceNameHint: 'ReGrip',
  sensorScaleDivisor: 10,
  calibrationStep: 5,
  defaultCalibrationValue: '-10160',
  scanTimeoutMs: 15000,
};
