import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Bluetooth, CheckCircle2 } from 'lucide-react-native';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { ble, theme } from '../src/config';
import { routes } from '../src/config/routes';
import { useApp } from '../src/context/AppContext';
import { connectGripDevice, disconnectGripDevice, sendCalibration, tareDevice } from '../src/ble/gripBle';
import { emitSensorReading } from '../src/ble/sensorEvents';

export default function DeviceConnectScreen() {
  const router = useRouter();
  const { connectDevice, skipDeviceConnection } = useApp();

  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [statusText, setStatusText] = useState('Disconnected');
  const [error, setError] = useState('');
  const [reading, setReading] = useState<number | null>(null);
  const [lastReadingAt, setLastReadingAt] = useState('');
  const [calibrationValue, setCalibrationValue] = useState(ble.defaultCalibrationValue);

  const isConnectedRef = useRef(false);

  const canAdjustCalibration = useMemo(() => {
    const n = Number(calibrationValue);
    return Number.isFinite(n);
  }, [calibrationValue]);

  useEffect(() => {
    isConnectedRef.current = isConnected;
  }, [isConnected]);

  useEffect(() => {
    return () => {
      if (!isConnectedRef.current) {
        void disconnectGripDevice();
      }
    };
  }, []);

  const handleConnect = async () => {
    setIsConnecting(true);
    setError('');
    setStatusText('Scanning…');

    try {
      await connectGripDevice({
        onStatus: (s) => setStatusText(s),
        onSensorReading: (data) => {
          setReading(data.scaled);
          setLastReadingAt(new Date().toLocaleString());
          emitSensorReading(data);
        },
      });
      setIsConnected(true);
      setStatusText('Connected');
    } catch (e) {
      setIsConnected(false);
      setStatusText('Disconnected');
      setError(e instanceof Error ? e.message : 'Failed to connect');
      await disconnectGripDevice();
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setIsConnecting(false);
    setError('');
    await disconnectGripDevice();
    setIsConnected(false);
    setStatusText('Disconnected');
    setReading(null);
    setLastReadingAt('');
  };

  const handleTare = async () => {
    setError('');
    try {
      await tareDevice();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to tare');
    }
  };

  const handleSendCalibration = async () => {
    setError('');
    try {
      await sendCalibration(calibrationValue);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send calibration');
    }
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Card style={styles.card}>
          <CardHeader>
            <View style={{ alignItems: 'center', gap: 8 }}>
              <View style={styles.iconWrap}>
                {isConnected ? (
                  <CheckCircle2 size={64} color={theme.colors.green400} />
                ) : (
                  <Bluetooth size={64} color={theme.colors.blue400} />
                )}
              </View>
              <Text style={styles.title}>Connect Your Device</Text>
              <Text style={styles.subtitle}>{isConnected ? 'Device connected successfully!' : 'Connect your grip strength measuring device via Bluetooth'}</Text>
              <Text style={styles.statusText}>{statusText}</Text>
            </View>
          </CardHeader>
          <CardContent style={{ gap: 10 }}>
            {!isConnected ? (
              <>
                <Button title={isConnecting ? 'Connecting…' : 'Connect Device'} onPress={handleConnect} disabled={isConnecting} />
                <Button
                  title="Skip This Step"
                  variant="outline"
                  onPress={() => {
                    skipDeviceConnection();
                    router.replace(routes.tabs);
                  }}
                />
                {isConnecting && (
                  <View style={{ alignItems: 'center', marginTop: 6 }}>
                    <ActivityIndicator color={theme.colors.blue400} />
                  </View>
                )}
              </>
            ) : (
              <>
                <View style={styles.readingCard}>
                  <Text style={styles.readingTitle}>Live Reading</Text>
                  <Text style={styles.readingValue}>{reading ?? '—'}</Text>
                  <Text style={styles.readingMeta}>Last reading: {lastReadingAt || '—'}</Text>

                  <Button title="TARE" variant="outline" onPress={handleTare} />
                </View>

                <View style={styles.readingCard}>
                  <Text style={styles.readingTitle}>Calibration</Text>
                  <View style={styles.calRow}>
                    <Pressable
                      style={[styles.calBtn, !canAdjustCalibration ? styles.calBtnDisabled : undefined]}
                      onPress={() => {
                        if (!canAdjustCalibration) return;
                        setCalibrationValue(String(Number(calibrationValue) - ble.calibrationStep));
                      }}
                    >
                      <Text style={styles.calBtnText}>−</Text>
                    </Pressable>

                    <TextInput
                      value={calibrationValue}
                      onChangeText={setCalibrationValue}
                      keyboardType="numeric"
                      style={styles.calInput}
                      placeholderTextColor={theme.colors.slate400}
                    />

                    <Pressable
                      style={[styles.calBtn, !canAdjustCalibration ? styles.calBtnDisabled : undefined]}
                      onPress={() => {
                        if (!canAdjustCalibration) return;
                        setCalibrationValue(String(Number(calibrationValue) + ble.calibrationStep));
                      }}
                    >
                      <Text style={styles.calBtnText}>+</Text>
                    </Pressable>
                  </View>

                  <Button title="Send Calibration" variant="outline" onPress={handleSendCalibration} />
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <Button
                  title="Continue"
                  onPress={() => {
                    connectDevice();
                    router.replace(routes.tabs);
                  }}
                />
                <Button title="Disconnect" variant="outline" onPress={handleDisconnect} />
              </>
            )}

            {!isConnected && error ? <Text style={styles.errorText}>{error}</Text> : null}
          </CardContent>
        </Card>
      </View>
    </GradientBackground>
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
    maxWidth: 420,
  },
  title: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },
  iconWrap: {
    marginBottom: 6,
  },
  statusText: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },
  readingCard: {
    backgroundColor: theme.colors.slate800,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.slate700,
    padding: theme.spacing.md,
    gap: 10,
  },
  readingTitle: {
    color: theme.colors.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  readingValue: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
    textAlign: 'center',
  },
  readingMeta: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  calBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.slate600,
    backgroundColor: theme.colors.slate700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calBtnDisabled: {
    opacity: 0.5,
  },
  calBtnText: {
    color: theme.colors.white,
    fontSize: 22,
    fontWeight: '700',
  },
  calInput: {
    width: 120,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.slate600,
    backgroundColor: theme.colors.slate700,
    paddingHorizontal: theme.spacing.md,
    color: theme.colors.white,
    textAlign: 'center',
  },
  errorText: {
    color: theme.colors.red400,
    marginTop: 4,
    textAlign: 'center',
  },
});
