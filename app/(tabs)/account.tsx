import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientBackground } from '../../src/components/layout/GradientBackground';
import { Button } from '../../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../../src/components/ui/Card';
import { SelectModal } from '../../src/components/ui/SelectModal';
import { Separator } from '../../src/components/ui/Separator';
import { options, theme } from '../../src/config';
import { useApp } from '../../src/context/AppContext';
import { formatLongDate } from '../../src/utils/dates';

export default function AccountTab() {
  const { userProfile, logout, language, setLanguage, hasConnectedDevice, disconnectDevice, connectDevice } = useApp();
  const [isReconnecting, setIsReconnecting] = useState(false);

  const injuryTypeName = useMemo(() => {
    const found = options.injuryTypes.find((t) => t.value === userProfile?.injuryType);
    return found?.label ?? userProfile?.injuryType ?? '';
  }, [userProfile?.injuryType]);

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Account</Text>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Profile Information</Text>
            <Text style={styles.cardSubtitle}>Your personal details</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            {userProfile ? (
              <>
                <Row label="Name" value={userProfile.name} />
                <Row label="Email" value={userProfile.email} />
                <Row label="Birth Date" value={formatLongDate(userProfile.birthDate)} />
                <Row label="Gender" value={userProfile.gender} />
                <Row label="Weight" value={`${userProfile.weight} kg`} />
                <Row label="Height" value={`${userProfile.height} cm`} />
                <Row label="Dominant Hand" value={userProfile.dominantHand} />
              </>
            ) : (
              <Text style={styles.emptyText}>No profile yet.</Text>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Injury Information</Text>
            <Text style={styles.cardSubtitle}>Details about your hand injury</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            {userProfile ? (
              <>
                <Row label="Injured Hand" value={userProfile.injuredHand} />
                <Row label="Injury Type" value={injuryTypeName} />
                <Row label="Injury Date" value={formatLongDate(userProfile.injuryDate)} />
              </>
            ) : (
              <Text style={styles.emptyText}>No injury info yet.</Text>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Bluetooth Device</Text>
            <Text style={styles.cardSubtitle}>Manage your grip strength measuring device</Text>
          </CardHeader>
          <CardContent style={{ gap: 10 }}>
            <View style={styles.statusRow}>
              <View style={{ gap: 4 }}>
                <Text style={styles.statusLabel}>Device Status</Text>
                <Text style={styles.statusValue}>{hasConnectedDevice ? 'Connected' : 'Not Connected'}</Text>
              </View>
              <View style={[styles.dot, { backgroundColor: hasConnectedDevice ? theme.colors.green400 : theme.colors.red400 }]} />
            </View>

            {hasConnectedDevice ? (
              <>
                <Button
                  title={isReconnecting ? 'Reconnecting...' : 'Reconnect Device'}
                  variant="outline"
                  disabled={isReconnecting}
                  onPress={() => {
                    setIsReconnecting(true);
                    setTimeout(() => {
                      connectDevice();
                      setIsReconnecting(false);
                      Alert.alert('Device connected successfully');
                    }, 2000);
                  }}
                />
                <Button
                  title="Disconnect Device"
                  variant="outline"
                  onPress={() => {
                    disconnectDevice();
                    Alert.alert('Device disconnected');
                  }}
                />
              </>
            ) : (
              <Button
                title={isReconnecting ? 'Connecting...' : 'Connect Device'}
                disabled={isReconnecting}
                onPress={() => {
                  setIsReconnecting(true);
                  setTimeout(() => {
                    connectDevice();
                    setIsReconnecting(false);
                    Alert.alert('Device connected successfully');
                  }, 2000);
                }}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>Settings</Text>
            <Text style={styles.cardSubtitle}>Manage your preferences</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            <SelectModal
              label="Language"
              placeholder="Select language"
              value={language as (typeof options.languages)[number]['value']}
              options={options.languages}
              onChange={(lang) => {
                setLanguage(lang);
                Alert.alert(`Language changed to ${lang === 'english' ? 'English' : 'Bosnian'}`);
              }}
            />

            <Separator />

            <Button
              title="Logout"
              variant="destructive"
              onPress={() => {
                logout();
                Alert.alert('Logged out successfully');
              }}
            />
          </CardContent>
        </Card>
      </ScrollView>
    </GradientBackground>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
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
  emptyText: {
    color: theme.colors.slate400,
  },
  rowLabel: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
  },
  rowValue: {
    color: theme.colors.white,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.slate600,
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
  },
  statusLabel: {
    color: theme.colors.white,
    fontWeight: '700',
  },
  statusValue: {
    color: theme.colors.slate400,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
