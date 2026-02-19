import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientBackground } from '../../src/components/layout/GradientBackground';
import { GripStrengthChart } from '../../src/components/charts/GripStrengthChart';
import { Button } from '../../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../../src/components/ui/Card';
import { Separator } from '../../src/components/ui/Separator';
import { theme } from '../../src/config';
import { useApp } from '../../src/context/AppContext';
import { formatLongDate, formatShortMonthDay } from '../../src/utils/dates';

export default function ProgressTab() {
  const { exerciseRecords, gripStrengthRecords, currentGripStrength } = useApp();
  const [showHistory, setShowHistory] = useState(false);

  const totalExercises = exerciseRecords.length;

  const chartData = useMemo(
    () =>
      gripStrengthRecords.map((r) => ({
        date: formatShortMonthDay(r.date),
        strength: r.strength,
      })),
    [gripStrengthRecords]
  );

  if (showHistory) {
    const allRecords = [
      ...exerciseRecords.map((record) => ({ type: 'exercise' as const, date: record.date, data: record })),
      ...gripStrengthRecords.map((record) => ({ type: 'grip' as const, date: record.date, data: record })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
      <GradientBackground>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Button title="Back to Progress" variant="ghost" onPress={() => setShowHistory(false)} />

          <Card>
            <CardHeader>
              <Text style={styles.cardTitle}>Activity History</Text>
              <Text style={styles.cardSubtitle}>Your complete exercise and measurement history</Text>
            </CardHeader>
            <CardContent style={{ gap: 12 }}>
              {allRecords.length === 0 ? (
                <Text style={styles.mutedText}>No history yet. Start exercising to see your progress!</Text>
              ) : (
                <View style={{ gap: 12 }}>
                  {allRecords.map((r, idx) => (
                    <View key={`${r.type}-${idx}`} style={{ gap: 12 }}>
                      {r.type === 'exercise' ? (
                        <View style={styles.historyRow}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.historyTitle}>{exerciseTypeName(r.data.type)}</Text>
                            <Text style={styles.mutedText}>{formatLongDate(r.date)}</Text>
                          </View>
                          <Text style={styles.completedText}>Completed</Text>
                        </View>
                      ) : (
                        <View style={styles.historyRow}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.historyTitle}>Grip Strength Measurement</Text>
                            <Text style={styles.mutedText}>{formatLongDate(r.date)}</Text>
                          </View>
                          <Text style={styles.kgText}>{r.data.strength} kg</Text>
                        </View>
                      )}
                      {idx < allRecords.length - 1 ? <Separator /> : null}
                    </View>
                  ))}
                </View>
              )}
            </CardContent>
          </Card>
        </ScrollView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Progress</Text>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Total Completed Exercises</Text>
            <Text style={styles.cardSubtitle}>Your overall exercise count</Text>
          </CardHeader>
          <CardContent>
            <Text style={styles.bigBlue}>{totalExercises}</Text>
            <Text style={styles.mutedText}>exercises completed</Text>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Current Grip Strength</Text>
            <Text style={styles.cardSubtitle}>Your latest measurement</Text>
          </CardHeader>
          <CardContent>
            <Text style={styles.bigGreen}>{currentGripStrength} kg</Text>
            <Text style={styles.mutedText}>grip strength</Text>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>History</Text>
            <Text style={styles.cardSubtitle}>View your exercise and measurement history</Text>
          </CardHeader>
          <CardContent>
            <Button title="View History" onPress={() => setShowHistory(true)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Grip Strength Progress</Text>
            <Text style={styles.cardSubtitle}>Track your improvement over time</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            <GripStrengthChart data={chartData} />
          </CardContent>
        </Card>
      </ScrollView>
    </GradientBackground>
  );
}

function exerciseTypeName(type: string) {
  switch (type) {
    case 'daily':
      return 'Daily Exercise';
    case 'with-equipment':
      return 'Exercise with Equipment';
    case 'without-equipment':
      return 'Exercise without Equipment';
    default:
      return 'Exercise';
  }
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.md,
    gap: 16,
  },
  pageTitle: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
  },
  cardTitle: {
    color: theme.colors.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: theme.colors.slate400,
    marginTop: 6,
  },
  mutedText: {
    color: theme.colors.slate400,
  },
  bigBlue: {
    color: theme.colors.blue400,
    fontSize: 56,
    fontWeight: '800',
  },
  bigGreen: {
    color: theme.colors.green400,
    fontSize: 56,
    fontWeight: '800',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyTitle: {
    color: theme.colors.white,
    fontWeight: '700',
  },
  completedText: {
    color: theme.colors.green400,
    fontWeight: '700',
  },
  kgText: {
    color: theme.colors.green400,
    fontWeight: '800',
    fontSize: theme.fontSize.lg,
  },
});
