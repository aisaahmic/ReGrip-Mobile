import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { ProgressBar } from '../src/components/ui/ProgressBar';
import { gripMeasurement, theme } from '../src/config';
import { useApp } from '../src/context/AppContext';

export default function GripMeasurementModal() {
  const router = useRouter();
  const { addGripStrengthRecord } = useApp();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurementComplete, setMeasurementComplete] = useState(false);
  const [measuredStrength, setMeasuredStrength] = useState(0);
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
    setProgress(0);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    intervalRef.current = null;
    timeoutRef.current = null;
  };

  const handleStartMeasurement = () => {
    reset();
    setIsMeasuring(true);

    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + gripMeasurement.tickStep);
      });
    }, gripMeasurement.tickMs);

    timeoutRef.current = setTimeout(() => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;

      const min = gripMeasurement.strengthMinKg;
      const max = gripMeasurement.strengthMaxKg;
      const strength = Math.floor(Math.random() * (max - min + 1)) + min;

      setMeasuredStrength(strength);
      setIsMeasuring(false);
      setMeasurementComplete(true);
      setProgress(100);
    }, gripMeasurement.durationMs);
  };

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
              {!isMeasuring && !measurementComplete && 'Press the button below to start measuring'}
              {isMeasuring && 'Measuring your grip strength...'}
              {measurementComplete && 'Measurement complete!'}
            </Text>
          </CardHeader>
          <CardContent style={{ gap: 16 }}>
            {!measurementComplete ? (
              <>
                {isMeasuring ? (
                  <View style={{ gap: 8 }}>
                    <ProgressBar value={progress} />
                    <Text style={styles.mutedText}>Squeeze the device as hard as you can</Text>
                  </View>
                ) : null}

                {!isMeasuring ? <Button title="Start Measurement" onPress={handleStartMeasurement} /> : null}

                <Button title="Close" variant="outline" onPress={handleClose} />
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
  bigBlue: {
    color: theme.colors.blue400,
    fontSize: 56,
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
});
