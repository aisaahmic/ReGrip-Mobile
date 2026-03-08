import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Hand } from 'lucide-react-native';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { SelectModal } from '../src/components/ui/SelectModal';
import { theme } from '../src/config';
import { routes } from '../src/config/routes';
import { useApp, type UserProfile } from '../src/context/AppContext';
import { formatISODate } from '../src/utils/dates';
import { useTranslation } from '../src/hooks/useTranslation';
import { useTranslatedOptions } from '../src/hooks/useTranslatedOptions';

type Step1Data = Pick<UserProfile, 'birthDate' | 'gender' | 'weight' | 'height'>;

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const options = useTranslatedOptions();
  const router = useRouter();
  const { completeOnboarding, tempUserData, hasCompletedOnboarding } = useApp();

  useEffect(() => {
    if (hasCompletedOnboarding) {
      router.replace(routes.deviceConnect);
    }
  }, [hasCompletedOnboarding, router]);

  const [step, setStep] = useState<1 | 2>(1);

  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');

  const step1Data: Step1Data | null = useMemo(() => {
    if (!birthDate || !gender || !weight || !height) return null;
    return {
      birthDate,
      gender,
      weight: Number(weight),
      height: Number(height),
    };
  }, [birthDate, gender, height, weight]);

  const [dominantHand, setDominantHand] = useState<'left' | 'right' | ''>('');
  const [injuredHand, setInjuredHand] = useState<'left' | 'right' | 'both' | ''>('');
  const [injuryType, setInjuryType] = useState<UserProfile['injuryType'] | ''>('');
  const [injuryDate, setInjuryDate] = useState('');

  const [birthDateOpen, setBirthDateOpen] = useState(false);
  const [injuryDateOpen, setInjuryDateOpen] = useState(false);

  if (step === 1) {
    return (
      <GradientBackground>
        <View style={styles.container}>
          <Card style={styles.card}>
            <CardHeader>
              <Text style={styles.title}>{t('onboarding.title')}</Text>
              <Text style={styles.subtitle}>{t('onboarding.subtitle')}</Text>
            </CardHeader>
            <CardContent style={styles.content}>
              <Text style={styles.label}>{t('onboarding.birthDate')}</Text>
              <Pressable 
                style={styles.input} 
                onPress={() => {
                  if (!birthDateOpen) {
                    setBirthDateOpen(true);
                  }
                }}
              >
                <Text style={[styles.inputText, !birthDate ? styles.placeholderText : undefined]}>
                  {birthDate || t('onboarding.selectDate')}
                </Text>
              </Pressable>

              <Text style={styles.label}>{t('onboarding.gender')}</Text>
              <View style={styles.row}>
                <ChoiceButton title={t('options.genders.male')} active={gender === 'male'} onPress={() => setGender('male')} />
                <ChoiceButton title={t('options.genders.female')} active={gender === 'female'} onPress={() => setGender('female')} />
              </View>

              <Text style={styles.label}>{t('onboarding.weight')}</Text>
              <TextInput
                value={weight}
                onChangeText={setWeight}
                placeholder="70"
                placeholderTextColor={theme.colors.slate400}
                style={styles.input}
                keyboardType="numeric"
              />

              <Text style={styles.label}>{t('onboarding.height')}</Text>
              <TextInput
                value={height}
                onChangeText={setHeight}
                placeholder="175"
                placeholderTextColor={theme.colors.slate400}
                style={styles.input}
                keyboardType="numeric"
              />

              <Button
                title={t('common.next')}
                onPress={() => {
                  if (!step1Data) return;
                  setStep(2);
                }}
                disabled={!step1Data}
                style={{ marginTop: theme.spacing.sm }}
              />

              <DatePickerModal
                open={birthDateOpen}
                title="Birth Date"
                value={birthDate}
                onChange={setBirthDate}
                onClose={() => setBirthDateOpen(false)}
              />
            </CardContent>
          </Card>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Card style={styles.card}>
          <CardHeader>
            <Text style={styles.title}>{t('onboarding.injuryInfo')}</Text>
            <Text style={styles.subtitle}>Tell us about your hand injury</Text>
          </CardHeader>
          <CardContent style={styles.content}>
            <Text style={styles.label}>{t('onboarding.dominantHand')}</Text>
            <View style={styles.row}>
              <ChoiceButton
                title={t('options.hands.left')}
                size="lg"
                icon={
                  <View style={{ transform: [{ scaleX: -1 }] }}>
                    <Hand size={48} color={theme.colors.blue400} />
                  </View>
                }
                active={dominantHand === 'left'}
                onPress={() => setDominantHand('left')}
              />
              <ChoiceButton
                title="Right"
                size="lg"
                icon={<Hand size={48} color={theme.colors.blue400} />}
                active={dominantHand === 'right'}
                onPress={() => setDominantHand('right')}
              />
            </View>

            <Text style={styles.label}>{t('onboarding.injuredHand')}</Text>
            <View style={styles.row3}>
              <ChoiceButton
                title={t('options.hands.left')}
                size="lg"
                icon={
                  <View style={{ transform: [{ scaleX: -1 }] }}>
                    <Hand size={44} color={theme.colors.blue400} />
                  </View>
                }
                active={injuredHand === 'left'}
                onPress={() => setInjuredHand('left')}
              />
              <ChoiceButton
                title={t('options.hands.right')}
                size="lg"
                icon={<Hand size={44} color={theme.colors.blue400} />}
                active={injuredHand === 'right'}
                onPress={() => setInjuredHand('right')}
              />
              <ChoiceButton
                title={t('options.hands.both')}
                size="lg"
                icon={
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <View style={{ transform: [{ scaleX: -1 }] }}>
                      <Hand size={36} color={theme.colors.blue400} />
                    </View>
                    <Hand size={36} color={theme.colors.blue400} />
                  </View>
                }
                active={injuredHand === 'both'}
                onPress={() => setInjuredHand('both')}
              />
            </View>

            <SelectModal
              label={t('onboarding.injuryType')}
              placeholder={t('onboarding.selectInjuryType')}
              value={injuryType}
              options={options.injuryTypes}
              onChange={(v) => setInjuryType(v)}
            />

            <Text style={styles.label}>{t('onboarding.injuryDate')}</Text>
            <Pressable 
              style={styles.input} 
              onPress={() => {
                if (!injuryDateOpen) {
                  setInjuryDateOpen(true);
                }
              }}
            >
              <Text style={[styles.inputText, !injuryDate ? styles.placeholderText : undefined]}>
                {injuryDate || t('onboarding.selectDate')}
              </Text>
            </Pressable>

            <View style={[styles.row, { marginTop: theme.spacing.sm }]}
            >
              <View style={{ flex: 1 }}>
                <Button title={t('common.back')} variant="outline" onPress={() => setStep(1)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={t('onboarding.complete')}
                  onPress={() => {
                    if (!step1Data) return;
                    if (!dominantHand || !injuredHand || !injuryType || !injuryDate) return;

                    completeOnboarding({
                      name: tempUserData?.name ?? '',
                      email: tempUserData?.email ?? '',
                      ...step1Data,
                      dominantHand,
                      injuredHand,
                      injuryType,
                      injuryDate,
                    });

                    router.replace(routes.deviceConnect);
                  }}
                  disabled={!step1Data || !dominantHand || !injuredHand || !injuryType || !injuryDate}
                />
              </View>
            </View>

            <DatePickerModal
              open={injuryDateOpen}
              title="Injury Date"
              value={injuryDate}
              onChange={setInjuryDate}
              onClose={() => setInjuryDateOpen(false)}
            />
          </CardContent>
        </Card>
      </View>
    </GradientBackground>
  );
}

function DatePickerModal({
  open,
  title,
  value,
  onChange,
  onClose,
}: {
  open: boolean;
  title: string;
  value: string;
  onChange: (iso: string) => void;
  onClose: () => void;
}) {
  const pickerDate = value ? new Date(value) : new Date();
  const [tempDate, setTempDate] = useState(pickerDate);

  useEffect(() => {
    if (!open) return;
    setTempDate(value ? new Date(value) : new Date());
  }, [open, value]);

  if (Platform.OS === 'web') {
    if (!open) return null;

    const WebTextInput = TextInput as unknown as React.ComponentType<any>;

    return (
      <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>{title}</Text>
            <WebTextInput
              style={[styles.input, styles.webDateInput]}
              value={value}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.colors.slate400}
              onChangeText={(t: string) => onChange(t)}
              onChange={(e: any) => {
                const next = e?.target?.value ?? e?.nativeEvent?.text;
                if (typeof next === 'string') onChange(next);
              }}
              type="date"
            />
            <Button title="Done" onPress={onClose} />
          </View>
        </View>
      </Modal>
    );
  }

  if (Platform.OS !== 'ios') {
    if (!open) return null;

    return (
      <DateTimePicker
        value={tempDate}
        mode="date"
        display="default"
        onChange={(event, date) => {
          if (event.type === 'dismissed') {
            onClose();
            return;
          }

          if (event.type === 'set' && date) {
            onChange(formatISODate(date));
            onClose();
          }
        }}
        themeVariant="dark"
      />
    );
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.pickerSheet}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="spinner"
            onChange={(event, date) => {
              if (date) setTempDate(date);
            }}
            themeVariant="dark"
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button title="Cancel" variant="outline" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Done"
                onPress={() => {
                  onChange(formatISODate(tempDate));
                  onClose();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ChoiceButton({
  title,
  active,
  onPress,
  icon,
  size = 'sm',
}: {
  title: string;
  active: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  size?: 'sm' | 'lg';
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.choice, size === 'lg' ? styles.choiceLarge : undefined, active ? styles.choiceActive : undefined]}
    >
      <View style={styles.choiceInner}>
        {icon ? <View style={styles.choiceIcon}>{icon}</View> : null}
        <Text style={styles.choiceText}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 520,
  },
  title: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    marginTop: 6,
  },
  content: {
    gap: 10,
  },
  label: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    marginTop: 6,
  },
  input: {
    height: 48,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.slate600,
    backgroundColor: theme.colors.slate700,
    paddingHorizontal: theme.spacing.md,
    color: theme.colors.white,
    justifyContent: 'center',
  },
  inputText: {
    color: theme.colors.white,
  },
  placeholderText: {
    color: theme.colors.slate400,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  row3: {
    flexDirection: 'row',
    gap: 10,
  },
  choice: {
    flex: 1,
    height: 48,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.slate600,
    backgroundColor: theme.colors.slate700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceLarge: {
    height: 96,
  },
  choiceInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  choiceIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceActive: {
    borderColor: theme.colors.blue600,
    backgroundColor: 'rgba(30, 58, 138, 0.35)',
  },
  choiceText: {
    color: theme.colors.white,
    fontWeight: '600',
  },
  pickerSheet: {
    backgroundColor: theme.colors.slate800,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.slate700,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  pickerTitle: {
    color: theme.colors.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  webDateInput: {
    paddingVertical: 12,
  },
});
