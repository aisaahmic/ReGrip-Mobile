import React, { useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Activity, Dumbbell, Hand } from 'lucide-react-native';

import { GradientBackground } from '../../src/components/layout/GradientBackground';
import { Button } from '../../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../../src/components/ui/Card';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { APP_NAME, theme, type ExerciseType } from '../../src/config';
import { routes } from '../../src/config/routes';
import { useApp, type WeekProgress } from '../../src/context/AppContext';
import { ExerciseFlow } from '../../src/features/exercise/ExerciseFlow';
import { useTranslation } from '../../src/hooks/useTranslation';

export default function TodaysExerciseTab() {
  const { t } = useTranslation();
  const { weekProgress } = useApp();
  const [activeFlow, setActiveFlow] = useState<ExerciseType | null>(null);

  const days: { key: keyof WeekProgress; label: string }[] = useMemo(
    () => [
      { key: 'monday', label: t('days.mon') },
      { key: 'tuesday', label: t('days.tue') },
      { key: 'wednesday', label: t('days.wed') },
      { key: 'thursday', label: t('days.thu') },
      { key: 'friday', label: t('days.fri') },
      { key: 'saturday', label: t('days.sat') },
      { key: 'sunday', label: t('days.sun') },
    ],
    [t]
  );

  const completedDays = useMemo(() => days.filter((d) => weekProgress[d.key]).length, [days, weekProgress]);
  const weekProgressPercentage = (completedDays / 7) * 100;

  if (activeFlow) {
    return (
      <GradientBackground>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ExerciseFlow type={activeFlow} onComplete={() => setActiveFlow(null)} />
        </ScrollView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.appTitle}>{APP_NAME}</Text>
          <Link href={routes.modal} asChild>
            <Button title={t('home.measureGripStrength')} leftIcon={<Activity size={16} color={theme.colors.white} />} />
          </Link>
        </View>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('home.weeklyProgress')}</Text>
            <Text style={styles.cardSubtitle}>{t('home.weeklyProgressSubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            <ProgressBar value={weekProgressPercentage} />
            <View style={styles.daysRow}>
              {days.map((day) => (
                <View key={day.key} style={{ flex: 1, gap: 8, alignItems: 'center' }}>
                  <View style={[styles.dayBox, weekProgress[day.key] ? styles.dayBoxDone : styles.dayBoxTodo]}>
                    <Text style={styles.dayLabel}>{day.label}</Text>
                  </View>
                </View>
              ))}
            </View>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('home.completeExercise')}</Text>
            <Text style={styles.cardSubtitle}>{t('home.completeExerciseSubtitle')}</Text>
          </CardHeader>
          <CardContent>
            <Button
              title={t('exercises.startExercise')}
              leftIcon={<Activity size={18} color={theme.colors.white} />}
              onPress={() => setActiveFlow('daily')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('home.extraExercises')}</Text>
            <Text style={styles.cardSubtitle}>{t('home.extraExercisesSubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            <View style={styles.extraRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.extraTitle}>{t('exercises.withEquipment')}</Text>
                <Text style={styles.extraSubtitle}>{t('home.useResistanceTools')}</Text>
              </View>
              <View style={styles.extraIcon}>
                <Dumbbell size={22} color={theme.colors.blue400} />
              </View>
              <Button title={t('exercises.startExercise')} onPress={() => setActiveFlow('with-equipment')} />
            </View>

            <View style={styles.extraRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.extraTitle}>{t('exercises.withoutEquipment')}</Text>
                <Text style={styles.extraSubtitle}>{t('home.bodyweightExercises')}</Text>
              </View>
              <View style={styles.extraIcon}>
                <Hand size={22} color={theme.colors.blue400} />
              </View>
              <Button title={t('exercises.startExercise')} onPress={() => setActiveFlow('without-equipment')} />
            </View>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  appTitle: {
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
  daysRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dayBox: {
    height: 48,
    width: '100%',
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBoxDone: {
    backgroundColor: theme.colors.green500,
  },
  dayBoxTodo: {
    backgroundColor: theme.colors.slate700,
  },
  dayLabel: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
  },
  extraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.slate700,
    backgroundColor: 'rgba(51, 65, 85, 0.3)',
  },
  extraIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  extraTitle: {
    color: theme.colors.white,
    fontWeight: '700',
  },
  extraSubtitle: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
  },
});
