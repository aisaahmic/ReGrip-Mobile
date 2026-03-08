import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { ProgressBar } from '../src/components/ui/ProgressBar';
import { gripMeasurement, theme } from '../src/config';
import { useApp } from '../src/context/AppContext';
import { connectGripDevice, isBleConnected } from '../src/ble/gripBle';
import { emitSensorReading, subscribeSensorReadings } from '../src/ble/sensorEvents';

export default function GripMeasurementModal() {
  const router = useRouter();
  const { addGripStrengthRecord } = useApp();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxGripRef = useRef<number>(0);
  const currentGripRef = useRef<number>(0);

  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurementComplete, setMeasurementComplete] = useState(false);
  const [measuredStrength, setMeasuredStrength] = useState(0);
  const [currentReading, setCurrentReading] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const reset = () => {
    setIsMeasuring(false);
    setMeasurementComplete(false);
    setMeasuredStrength(0);
    setCurrentReading(0);
    setProgress(0);
    setIsConnecting(false);
    setConnectionStatus('');
    setConnectionError('');
    maxGripRef.current = 0;
    currentGripRef.current = 0;
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    intervalRef.current = null;
    timeoutRef.current = null;
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    setConnectionError('');
    setConnectionStatus('Scanning for device...');

    try {
      await connectGripDevice({
        onStatus: (status) => setConnectionStatus(status),
        onSensorReading: (data) => {
          emitSensorReading(data);
        },
      });
      setConnectionStatus('Connected');
      setIsConnecting(false);
      // Auto-start measurement after connection
      setTimeout(() => startMeasurement(), 500);
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : 'Failed to connect');
      setConnectionStatus('');
      setIsConnecting(false);
    }
  };

  const startMeasurement = () => {
    setIsMeasuring(true);
    setMeasurementComplete(false);
    setMeasuredStrength(0);
    setCurrentReading(0);
    setProgress(0);
    maxGripRef.current = 0;
    currentGripRef.current = 0;

    // Progress bar update interval
    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + gripMeasurement.tickStep);
      });
      
      // Update current reading display
      setCurrentReading(currentGripRef.current);
    }, gripMeasurement.tickMs);

    // Measurement duration timeout
    timeoutRef.current = setTimeout(() => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;

      // Use maximum grip value recorded during measurement
      const maxStrength = maxGripRef.current;
      setMeasuredStrength(maxStrength);
      setIsMeasuring(false);
      setMeasurementComplete(true);
      setProgress(100);
    }, gripMeasurement.durationMs);
  };

  const handleStartMeasurement = () => {
    if (!isBleConnected()) {
      handleConnect();
      return;
    }

    startMeasurement();
  };

  // Listen to BLE sensor readings and track maximum
  useEffect(() => {
    if (!isMeasuring) return;

    const unsubscribe = subscribeSensorReadings((reading) => {
      const { scaled } = reading;
      currentGripRef.current = scaled;
      
      // Track maximum value
      if (scaled > maxGripRef.current) {
        maxGripRef.current = scaled;
      }
    });
    
    return () => {
      unsubscribe();
    };
  }, [isMeasuring]);

  const handleClose = () => {
    reset();
    router.back();
  };

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <CardHeader>
            <Text style={styles.title}>Measure Grip Strength</Text>
            <Text style={styles.subtitle}>
              {isConnecting && 'Connecting to device...'}
              {!isConnecting && !isMeasuring && !measurementComplete && 'Press the button below to start measuring'}
              {isMeasuring && 'Measuring your grip strength...'}
              {measurementComplete && 'Measurement complete!'}
            </Text>
          </CardHeader>
          <CardContent style={{ gap: 16 }}>
            {isConnecting ? (
              <View style={{ gap: 12, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={theme.colors.blue400} />
                <Text style={styles.mutedText}>{connectionStatus}</Text>
                {connectionError ? (
                  <>
                    <Text style={styles.errorText}>{connectionError}</Text>
                    <Button title="Retry" onPress={handleConnect} />
                    <Button title="Cancel" variant="outline" onPress={handleClose} />
                  </>
                ) : null}
              </View>
            ) : !measurementComplete ? (
              <>
                {isMeasuring ? (
                  <View style={{ gap: 8 }}>
                    <View style={{ alignItems: 'center', marginBottom: 12 }}>
                      <Text style={styles.liveReading}>{currentReading} kg</Text>
                      <Text style={styles.mutedText}>Current reading</Text>
                    </View>
                    <ProgressBar value={progress} />
                    <Text style={styles.mutedText}>Squeeze the device as hard as you can</Text>
                  </View>
                ) : null}

                {!isMeasuring ? <Button title="Start Measurement" onPress={handleStartMeasurement} /> : null}

                <Button title="Close" onPress={handleClose} />
              </>
            ) : (
              <>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <Text style={styles.bigBlue}>{measuredStrength} kg</Text>
                  <Text style={styles.mutedText}>Current grip strength</Text>
                </View>

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Save"
                      onPress={() => {
                        addGripStrengthRecord(measuredStrength);
                        handleClose();
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button title="Discard" variant="outline" onPress={handleClose} />
                  </View>
                </View>
              </>
            )}
          </CardContent>
        </Card>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.md,
    gap: 16,
  },
  title: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.colors.slate400,
    marginTop: 6,
  },
  mutedText: {
    color: theme.colors.slate400,
    textAlign: 'center',
  },
  liveReading: {
    color: theme.colors.blue400,
    fontSize: 42,
    fontWeight: '800',
  },
  bigBlue: {
    color: theme.colors.blue400,
    fontSize: 56,
    fontWeight: '800',
  },
  errorText: {
    color: theme.colors.red400,
    textAlign: 'center',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
});
