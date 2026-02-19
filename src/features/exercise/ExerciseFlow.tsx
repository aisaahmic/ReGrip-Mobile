import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { exercises, type ExerciseType, theme } from '../../config';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';

export function ExerciseFlow({ type, onComplete }: { type: ExerciseType; onComplete: () => void }) {
  const { addExerciseRecord } = useApp();
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const items = exercises[type];
  const currentExercise = items[currentExerciseIndex];

  const progress = useMemo(() => {
    if (!items.length) return 0;
    return ((currentExerciseIndex + 1) / items.length) * 100;
  }, [currentExerciseIndex, items.length]);

  const handleNext = () => {
    if (currentExerciseIndex < items.length - 1) {
      setCurrentExerciseIndex((p) => p + 1);
      return;
    }

    setIsComplete(true);
    addExerciseRecord(type);
  };

  const handleBack = () => {
    if (isComplete) {
      onComplete();
      return;
    }

    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex((p) => p - 1);
      return;
    }

    onComplete();
  };

  if (isComplete) {
    return (
      <View style={styles.container}>
        <Button title="Back to Exercises" variant="ghost" onPress={handleBack} />

        <Card>
          <CardHeader>
            <Text style={styles.title}>Great Job!</Text>
            <Text style={styles.subtitle}>You’ve completed your exercise session</Text>
          </CardHeader>
          <CardContent>
            <Button title="Done" onPress={onComplete} />
          </CardContent>
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button title="Back" variant="ghost" onPress={handleBack} />

      <View style={{ gap: 8 }}>
        <View style={styles.progressRow}>
          <Text style={styles.metaText}>
            Exercise {currentExerciseIndex + 1} of {items.length}
          </Text>
          <Text style={styles.metaText}>{Math.round(progress)}% Complete</Text>
        </View>
        <ProgressBar value={progress} />
      </View>

      <Card>
        <CardHeader>
          <Text style={styles.title}>{currentExercise?.name}</Text>
          <Text style={styles.subtitle}>
            {currentExercise?.duration}
            {currentExercise?.reps ? ` • ${currentExercise.reps}` : ''}
          </Text>
        </CardHeader>
        <CardContent style={{ gap: 16 }}>
          <Text style={styles.description}>{currentExercise?.description}</Text>

          <View style={styles.instructionsBox}>
            <Text style={styles.instructionsTitle}>Instructions</Text>
            <Text style={styles.instructionsText}>
              Perform this exercise slowly and carefully. Stop if you feel any pain. Focus on controlled movements and proper
              form.
            </Text>
          </View>

          <Button
            title={currentExerciseIndex < items.length - 1 ? 'Next Exercise' : 'Complete Session'}
            onPress={handleNext}
          />
        </CardContent>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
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
  description: {
    color: theme.colors.white,
    fontSize: theme.fontSize.md,
    lineHeight: 22,
  },
  instructionsBox: {
    backgroundColor: 'rgba(30, 58, 138, 0.35)',
    borderWidth: 1,
    borderColor: theme.colors.blue400,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  instructionsTitle: {
    color: theme.colors.blue400,
    fontWeight: '700',
    marginBottom: 4,
  },
  instructionsText: {
    color: theme.colors.white,
    opacity: 0.9,
  },
});
