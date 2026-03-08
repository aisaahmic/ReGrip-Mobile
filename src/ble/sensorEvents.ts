type SensorCallback = (reading: { raw: string; scaled: number }) => void;

let listeners: SensorCallback[] = [];

export function subscribeSensorReadings(callback: SensorCallback) {
  listeners.push(callback);
  
  return () => {
    listeners = listeners.filter((cb) => cb !== callback);
  };
}

export function emitSensorReading(reading: { raw: string; scaled: number }) {
  listeners.forEach((cb) => cb(reading));
}
