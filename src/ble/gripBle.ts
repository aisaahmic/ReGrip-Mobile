import { Buffer } from 'buffer';
import { BleManager, type Device, type Subscription } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform } from 'react-native';

import { ble } from '../config';

let manager: BleManager | null = null;
let connectedDevice: Device | null = null;
let sensorSubscription: Subscription | null = null;

const SENSOR_MONITOR_TRANSACTION_ID = 'regrip_sensor_monitor';

function getManager() {
  if (!manager) manager = new BleManager();
  return manager;
}

async function ensureConnectedAndDiscovered() {
  if (!connectedDevice) {
    throw new Error('No connected device');
  }

  const isConnected = await connectedDevice.isConnected();
  if (!isConnected) {
    connectedDevice = await connectedDevice.connect();
  }

  connectedDevice = await connectedDevice.discoverAllServicesAndCharacteristics();
  return connectedDevice;
}

async function safeWriteForServiceCharacteristic({
  serviceUuid,
  characteristicUuid,
  base64Value,
}: {
  serviceUuid: string;
  characteristicUuid: string;
  base64Value: string;
}) {
  const device = await ensureConnectedAndDiscovered();

  try {
    await device.writeCharacteristicWithResponseForService(serviceUuid, characteristicUuid, base64Value);
    return;
  } catch {
    await device.writeCharacteristicWithoutResponseForService(serviceUuid, characteristicUuid, base64Value);
  }
}

export async function requestBlePermissions() {
  if (Platform.OS !== 'android') return true;

  const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : 0;

  if (apiLevel >= 31) {
    const scan = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
    const connect = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
    return scan === PermissionsAndroid.RESULTS.GRANTED && connect === PermissionsAndroid.RESULTS.GRANTED;
  }

  const fineLocation = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return fineLocation === PermissionsAndroid.RESULTS.GRANTED;
}

export function isBleConnected() {
  return Boolean(connectedDevice);
}

export async function disconnectGripDevice() {
  const m = getManager();

  try {
    m.stopDeviceScan();
  } catch {
    // ignore
  }

  try {
    m.cancelTransaction(SENSOR_MONITOR_TRANSACTION_ID);
  } catch {
    // ignore
  }

  // On some Android versions, removing the monitor subscription can trigger a
  // native crash inside react-native-ble-plx (cancelTransaction). We rely on
  // cancelConnection() to stop notifications and just clear the JS reference.
  sensorSubscription = null;

  if (connectedDevice) {
    try {
      await connectedDevice.cancelConnection();
    } catch {
      // ignore
    }
    connectedDevice = null;
  }

  // stopDeviceScan already attempted above
}

export async function connectGripDevice({
  onSensorReading,
  onStatus,
}: {
  onSensorReading: (reading: { raw: string; scaled: number }) => void;
  onStatus?: (status: string) => void;
}) {
  const permitted = await requestBlePermissions();
  if (!permitted) {
    throw new Error('Bluetooth permission not granted');
  }

  const m = getManager();

  const state = await m.state();
  if (state !== 'PoweredOn') {
    throw new Error('Bluetooth is not powered on');
  }

  await disconnectGripDevice();

  onStatus?.('Scanning…');

  return await new Promise<Device>((resolve, reject) => {
    let settled = false;

    type Candidate = { device: Device; score: number };
    const candidates = new Map<string, Candidate>();

    const scoreDevice = (device: Device) => {
      const name = (device.name ?? device.localName ?? '').toLowerCase();
      const hint = (ble.deviceNameHint ?? '').toLowerCase();

      let score = 0;
      if (hint && name.includes(hint)) score += 100;
      if (device.serviceUUIDs?.includes(ble.serviceUuid)) score += 50;
      if (typeof device.rssi === 'number') score += Math.max(-100, Math.min(0, device.rssi));

      return score;
    };

    const chooseBestCandidate = () => {
      let best: Candidate | null = null;
      for (const c of candidates.values()) {
        if (!best || c.score > best.score) best = c;
      }
      return best?.device ?? null;
    };

    const stopAndRejectNoDevice = () => {
      if (settled) return;
      settled = true;
      try {
        m.stopDeviceScan();
      } catch {
        // ignore
      }

      const hint = ble.deviceNameHint ? ` (hint: ${ble.deviceNameHint})` : '';
      reject(new Error(`No device found${hint}. Make sure Bluetooth is on and the device is advertising.`));
    };

    const timeoutId = setTimeout(() => {
      const best = chooseBestCandidate();
      if (best) {
        // connect to best candidate we saw during scan
        void (async () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutId);
          try {
            onStatus?.('Connecting…');
            m.stopDeviceScan();

            const connected = await best.connect();
            const ready = await connected.discoverAllServicesAndCharacteristics();
            connectedDevice = ready;

            onStatus?.('Connected');

            sensorSubscription = ready.monitorCharacteristicForService(
              ble.serviceUuid,
              ble.sensorCharUuid,
              (monitorError, characteristic) => {
                if (monitorError) return;
                const base64 = characteristic?.value;
                if (!base64) return;

                const raw = Buffer.from(base64, 'base64').toString('utf8').trim();
                const numeric = Number(raw);
                if (!Number.isFinite(numeric)) return;

                const scaled = Math.round(numeric / ble.sensorScaleDivisor);
                onSensorReading({ raw, scaled });
              },
              SENSOR_MONITOR_TRANSACTION_ID
            );

            resolve(ready);
          } catch (e) {
            connectedDevice = null;
            sensorSubscription?.remove();
            sensorSubscription = null;
            reject(e instanceof Error ? e : new Error('Failed to connect'));
          }
        })();
        return;
      }

      stopAndRejectNoDevice();
    }, ble.scanTimeoutMs);

    m.startDeviceScan(null, null, async (error, device) => {
      if (settled) return;

      if (error) {
        settled = true;
        clearTimeout(timeoutId);
        reject(error);
        return;
      }

      if (!device) return;

      const score = scoreDevice(device);
      if (!candidates.has(device.id)) {
        candidates.set(device.id, { device, score });
      } else {
        const existing = candidates.get(device.id);
        if (existing) candidates.set(device.id, { device, score: Math.max(existing.score, score) });
      }

      const hint = (ble.deviceNameHint ?? '').toLowerCase();
      const name = (device.name ?? device.localName ?? '').toLowerCase();
      const isLikelyMatch = Boolean(hint && name.includes(hint)) || device.serviceUUIDs?.includes(ble.serviceUuid);
      if (!isLikelyMatch) return;

      settled = true;
      clearTimeout(timeoutId);

      try {
        onStatus?.('Connecting…');
        m.stopDeviceScan();

        const connected = await device.connect();
        const ready = await connected.discoverAllServicesAndCharacteristics();
        connectedDevice = ready;

        onStatus?.('Connected');

        sensorSubscription = ready.monitorCharacteristicForService(
          ble.serviceUuid,
          ble.sensorCharUuid,
          (monitorError, characteristic) => {
            if (monitorError) return;
            const base64 = characteristic?.value;
            if (!base64) return;

            const raw = Buffer.from(base64, 'base64').toString('utf8').trim();
            const numeric = Number(raw);
            if (!Number.isFinite(numeric)) return;

            const scaled = Math.round(numeric / ble.sensorScaleDivisor);
            onSensorReading({ raw, scaled });
          },
          SENSOR_MONITOR_TRANSACTION_ID
        );

        resolve(ready);
      } catch (e) {
        connectedDevice = null;
        sensorSubscription?.remove();
        sensorSubscription = null;
        reject(e instanceof Error ? e : new Error('Failed to connect'));
      }
    });
  });
}

export async function tareDevice() {
  const payload = Buffer.from([1]).toString('base64');
  await safeWriteForServiceCharacteristic({
    serviceUuid: ble.serviceUuid,
    characteristicUuid: ble.tareCharUuid,
    base64Value: payload,
  });
}

export async function sendCalibration(value: string) {
  const str = String(value);
  const payload = Buffer.from(str, 'utf8').toString('base64');
  await safeWriteForServiceCharacteristic({
    serviceUuid: ble.serviceUuid,
    characteristicUuid: ble.calibrationCharUuid,
    base64Value: payload,
  });
}
