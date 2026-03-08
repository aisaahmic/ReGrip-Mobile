import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { Hand } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { GradientBackground } from '../../src/components/layout/GradientBackground';
import { Button } from '../../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../../src/components/ui/Card';
import { SelectModal } from '../../src/components/ui/SelectModal';
import { Separator } from '../../src/components/ui/Separator';
import { theme } from '../../src/config';
import { useApp } from '../../src/context/AppContext';
import { useTranslatedOptions } from '../../src/hooks/useTranslatedOptions';
import { formatLongDate } from '../../src/utils/dates';
import { connectGripDevice, disconnectGripDevice, isBleConnected } from '../../src/ble/gripBle';
import { emitSensorReading } from '../../src/ble/sensorEvents';
import { auth, db } from '../../src/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import type { UserProfile } from '../../src/context/AppContext';
import { useTranslation } from '../../src/hooks/useTranslation';

export default function AccountTab() {
  const router = useRouter();
  const { t } = useTranslation();
  const options = useTranslatedOptions();
  const { userProfile, logout, language, setLanguage, hasConnectedDevice, disconnectDevice: updateDeviceFlag, connectDevice: setDeviceFlag, completeOnboarding } = useApp();
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('');
  
  // Edit profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingInjury, setIsEditingInjury] = useState(false);
  const [editedProfile, setEditedProfile] = useState<UserProfile | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBirthDatePicker, setShowBirthDatePicker] = useState(false);
  
  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [isActuallyConnected, setIsActuallyConnected] = useState(false);

  // Check actual BLE connection state on mount and periodically
  React.useEffect(() => {
    const checkConnection = () => {
      const connected = isBleConnected();
      setIsActuallyConnected(connected);
      
      // Sync AppContext flag with actual state
      if (connected && !hasConnectedDevice) {
        setDeviceFlag();
      } else if (!connected && hasConnectedDevice) {
        updateDeviceFlag();
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 2000);
    return () => clearInterval(interval);
  }, [hasConnectedDevice, setDeviceFlag, updateDeviceFlag]);

  // Helper function to get translated label for a value
  const getOptionLabel = (optionArray: { value: string; label: string }[], value: string) => {
    return optionArray.find((opt) => opt.value === value)?.label || value;
  };

  const injuryTypeName = userProfile?.injuryType
    ? getOptionLabel(options.injuryTypes, userProfile.injuryType)
    : '';
  
  const genderLabel = userProfile?.gender
    ? getOptionLabel(options.genders, userProfile.gender)
    : '';
  
  const dominantHandLabel = userProfile?.dominantHand
    ? getOptionLabel(options.dominantHands, userProfile.dominantHand)
    : '';
  
  const injuredHandLabel = userProfile?.injuredHand
    ? getOptionLabel(options.hands, userProfile.injuredHand)
    : '';

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>{t('account.title')}</Text>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('account.profileInfo')}</Text>
            <Text style={styles.cardSubtitle}>{t('account.profileSubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            {userProfile ? (
              <>
                <Row label={t('common.name')} value={userProfile.name} />
                <Row label={t('common.email')} value={userProfile.email} />
                <Row label={t('onboarding.birthDate')} value={formatLongDate(userProfile.birthDate)} />
                <Row label={t('onboarding.gender')} value={genderLabel} />
                <Row label={t('onboarding.weight')} value={`${userProfile.weight} kg`} />
                <Row label={t('onboarding.height')} value={`${userProfile.height} cm`} />
                <DominantHandRow dominantHand={userProfile.dominantHand} />
                
                <Button 
                  title={t('account.editProfile')} 
                  variant="outline"
                  onPress={() => {
                    setEditedProfile({ ...userProfile });
                    setIsEditingProfile(true);
                  }}
                />
              </>
            ) : (
              <Text style={styles.emptyText}>{t('account.noProfile')}</Text>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('account.injuryInfo')}</Text>
            <Text style={styles.cardSubtitle}>{t('account.injurySubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            {userProfile ? (
              <>
                <InjuredHandRow injuredHand={userProfile.injuredHand} />
                <Row label={t('onboarding.injuryType')} value={injuryTypeName} />
                <Row label={t('onboarding.injuryDate')} value={formatLongDate(userProfile.injuryDate)} />
                
                <Button 
                  title={t('account.editInjuryInfo')} 
                  variant="outline"
                  onPress={() => {
                    setEditedProfile({ ...userProfile });
                    setIsEditingInjury(true);
                  }}
                />
              </>
            ) : (
              <Text style={styles.emptyText}>{t('account.noInjuryInfo')}</Text>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('account.bluetoothDevice')}</Text>
            <Text style={styles.cardSubtitle}>{t('account.bluetoothSubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 10 }}>
            <View style={styles.statusRow}>
              <View style={{ gap: 4 }}>
                <Text style={styles.statusLabel}>{t('account.deviceStatus')}</Text>
                <Text style={styles.statusValue}>{isActuallyConnected ? t('account.connected') : t('account.notConnected')}</Text>
              </View>
              <View style={[styles.dot, { backgroundColor: isActuallyConnected ? theme.colors.green400 : theme.colors.red400 }]} />
            </View>

            {connectionStatus ? (
              <Text style={styles.statusText}>{connectionStatus}</Text>
            ) : null}

            {isActuallyConnected ? (
              <>
                <Button
                  title={isConnecting ? t('deviceConnect.connecting') : t('account.reconnectDevice')}
                  variant="outline"
                  disabled={isConnecting}
                  onPress={async () => {
                    setIsConnecting(true);
                    setConnectionStatus('Disconnecting...');
                    await disconnectGripDevice();
                    updateDeviceFlag();
                    
                    setConnectionStatus('Scanning...');
                    try {
                      await connectGripDevice({
                        onStatus: (status) => setConnectionStatus(status),
                        onSensorReading: (data) => emitSensorReading(data),
                      });
                      setDeviceFlag();
                      setConnectionStatus('');
                      Toast.show({
                        type: 'success',
                        text1: 'Device reconnected successfully',
                        position: 'bottom',
                      });
                    } catch (error) {
                      setConnectionStatus('');
                      Toast.show({
                        type: 'error',
                        text1: 'Failed to reconnect',
                        text2: error instanceof Error ? error.message : 'Unknown error',
                        position: 'bottom',
                      });
                    } finally {
                      setIsConnecting(false);
                    }
                  }}
                />
                <Button
                  title="Disconnect Device"
                  variant="outline"
                  onPress={async () => {
                    await disconnectGripDevice();
                    updateDeviceFlag();
                    Toast.show({
                      type: 'success',
                      text1: 'Device disconnected',
                      position: 'bottom',
                    });
                  }}
                />
              </>
            ) : (
              <Button
                title={isConnecting ? t('deviceConnect.connecting') : t('account.connectDevice')}
                disabled={isConnecting}
                onPress={async () => {
                  setIsConnecting(true);
                  setConnectionStatus(t('account.scanning'));
                  try {
                    await connectGripDevice({
                      onStatus: (status) => setConnectionStatus(status),
                      onSensorReading: (data) => emitSensorReading(data),
                    });
                    setDeviceFlag();
                    setConnectionStatus('');
                    Toast.show({
                      type: 'success',
                      text1: 'Device connected successfully',
                      position: 'bottom',
                    });
                  } catch (error) {
                    setConnectionStatus('');
                    Toast.show({
                      type: 'error',
                      text1: 'Connection failed',
                      text2: error instanceof Error ? error.message : 'Unknown error',
                      position: 'bottom',
                    });
                  } finally {
                    setIsConnecting(false);
                  }
                }}
              />
            )}
          </CardContent>
        </Card>


        <Card>
          <CardHeader>
            <Text style={styles.cardTitle}>{t('account.settings')}</Text>
            <Text style={styles.cardSubtitle}>{t('account.settingsSubtitle')}</Text>
          </CardHeader>
          <CardContent style={{ gap: 12 }}>
            <SelectModal
              label={t('account.language')}
              placeholder={t('account.language')}
              value={language as (typeof options.languages)[number]['value']}
              options={options.languages}
              onChange={(lang) => {
                setLanguage(lang);
                Toast.show({
                  type: 'success',
                  text1: t('common.success'),
                  position: 'bottom',
                });
              }}
            />

            <Separator />

            <Button
              title={t('account.changePassword')}
              variant="outline"
              onPress={() => setShowChangePasswordModal(true)}
            />

            <Button
              title={t('common.logout')}
              variant="destructive"
              onPress={() => {
                logout();
                Toast.show({
                  type: 'success',
                  text1: t('auth.logoutSuccess'),
                  position: 'bottom',
                });
                router.replace('/login');
              }}
            />
          </CardContent>
        </Card>
      </ScrollView>
      
      {renderEditProfileModal()}
      {renderEditInjuryModal()}
      {renderChangePasswordModal()}
    </GradientBackground>
  );
  
  async function handleSaveProfile() {
    if (!editedProfile || !auth.currentUser) return;
    
    setIsSavingProfile(true);
    try {
      await setDoc(
        doc(db, 'users', auth.currentUser.uid),
        {
          ...editedProfile,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      
      completeOnboarding(editedProfile);
      setIsEditingProfile(false);
      Toast.show({
        type: 'success',
        text1: 'Profile updated successfully',
        position: 'bottom',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to update profile',
        text2: error instanceof Error ? error.message : 'Unknown error',
        position: 'bottom',
      });
    } finally {
      setIsSavingProfile(false);
    }
  }
  
  async function handleSaveInjury() {
    if (!editedProfile || !auth.currentUser) return;
    
    setIsSavingProfile(true);
    try {
      await setDoc(
        doc(db, 'users', auth.currentUser.uid),
        {
          ...editedProfile,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      
      completeOnboarding(editedProfile);
      setIsEditingInjury(false);
      Toast.show({
        type: 'success',
        text1: 'Injury information updated successfully',
        position: 'bottom',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to update injury information',
        text2: error instanceof Error ? error.message : 'Unknown error',
        position: 'bottom',
      });
    } finally {
      setIsSavingProfile(false);
    }
  }
  
  async function handleChangePassword() {
    if (!auth.currentUser || !currentPassword || !newPassword || !confirmPassword) return;
    
    if (newPassword !== confirmPassword) {
      Toast.show({
        type: 'error',
        text1: 'Passwords do not match',
        position: 'bottom',
      });
      return;
    }
    
    if (newPassword.length < 6) {
      Toast.show({
        type: 'error',
        text1: 'Password must be at least 6 characters',
        position: 'bottom',
      });
      return;
    }
    
    setIsChangingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(
        auth.currentUser.email!,
        currentPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);
      
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowChangePasswordModal(false);
      
      Toast.show({
        type: 'success',
        text1: 'Password changed successfully',
        position: 'bottom',
      });
    } catch (error: any) {
      let errorMessage = 'Failed to change password';
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'Current password is incorrect';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak';
      }
      
      Toast.show({
        type: 'error',
        text1: errorMessage,
        position: 'bottom',
      });
    } finally {
      setIsChangingPassword(false);
    }
  }
  
  function renderEditProfileModal() {
    if (!editedProfile) return null;
    
    return (
      <Modal visible={isEditingProfile} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsEditingProfile(false)} />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('editProfile.title')}</Text>
            
            <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 12 }}>
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('common.name')}</Text>
                  <TextInput
                    style={styles.input}
                    value={editedProfile.name}
                    onChangeText={(text) => setEditedProfile({ ...editedProfile, name: text })}
                    placeholder={t('onboarding.namePlaceholder')}
                    placeholderTextColor={theme.colors.slate400}
                  />
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.birthDate')}</Text>
                  <Pressable
                    style={styles.input}
                    onPress={() => setShowBirthDatePicker(true)}
                  >
                    <Text style={{ color: theme.colors.white }}>
                      {editedProfile.birthDate || t('onboarding.selectDate')}
                    </Text>
                  </Pressable>
                  {showBirthDatePicker && (
                    <DateTimePicker
                      value={editedProfile.birthDate ? new Date(editedProfile.birthDate) : new Date()}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(event, selectedDate) => {
                        setShowBirthDatePicker(Platform.OS === 'ios');
                        if (selectedDate) {
                          const dateStr = selectedDate.toISOString().split('T')[0];
                          setEditedProfile({ ...editedProfile, birthDate: dateStr });
                        }
                      }}
                    />
                  )}
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.gender')}</Text>
                  <SelectModal
                    label=""
                    placeholder={t('onboarding.selectGender')}
                    value={editedProfile.gender as (typeof options.genders)[number]['value']}
                    options={options.genders}
                    onChange={(value) => setEditedProfile({ ...editedProfile, gender: value })}
                  />
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.weight')}</Text>
                  <TextInput
                    style={styles.input}
                    value={String(editedProfile.weight)}
                    onChangeText={(text) => setEditedProfile({ ...editedProfile, weight: Number(text) || 0 })}
                    keyboardType="numeric"
                    placeholder={t('onboarding.weightPlaceholder')}
                    placeholderTextColor={theme.colors.slate400}
                  />
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.height')}</Text>
                  <TextInput
                    style={styles.input}
                    value={String(editedProfile.height)}
                    onChangeText={(text) => setEditedProfile({ ...editedProfile, height: Number(text) || 0 })}
                    keyboardType="numeric"
                    placeholder={t('onboarding.heightPlaceholder')}
                    placeholderTextColor={theme.colors.slate400}
                  />
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.dominantHand')}</Text>
                  <SelectModal
                    label=""
                    placeholder={t('onboarding.selectDominantHand')}
                    value={editedProfile.dominantHand as (typeof options.dominantHands)[number]['value']}
                    options={options.dominantHands}
                    onChange={(value) => setEditedProfile({ ...editedProfile, dominantHand: value })}
                  />
                </View>
              </View>
            </ScrollView>
            
            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                title={isSavingProfile ? t('editProfile.saving') : t('editProfile.saveChanges')}
                disabled={isSavingProfile}
                onPress={handleSaveProfile}
              />
              <Button
                title={t('common.cancel')}
                variant="outline"
                onPress={() => setIsEditingProfile(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }
  
  function renderChangePasswordModal() {
    return (
      <Modal visible={showChangePasswordModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowChangePasswordModal(false)} />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('changePassword.title')}</Text>
            
            <View style={{ gap: 12 }}>
              <View style={{ gap: 8 }}>
                <Text style={styles.inputLabel}>{t('changePassword.currentPassword')}</Text>
                <TextInput
                  style={styles.input}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                  placeholder={t('changePassword.currentPasswordPlaceholder')}
                  placeholderTextColor={theme.colors.slate400}
                />
              </View>
              
              <View style={{ gap: 8 }}>
                <Text style={styles.inputLabel}>{t('changePassword.newPassword')}</Text>
                <TextInput
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                  placeholder={t('changePassword.newPasswordPlaceholder')}
                  placeholderTextColor={theme.colors.slate400}
                />
              </View>
              
              <View style={{ gap: 8 }}>
                <Text style={styles.inputLabel}>{t('changePassword.confirmPassword')}</Text>
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  placeholder={t('changePassword.confirmPasswordPlaceholder')}
                  placeholderTextColor={theme.colors.slate400}
                />
              </View>
            </View>
            
            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                title={isChangingPassword ? t('changePassword.changing') : t('changePassword.changeButton')}
                disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
                onPress={async () => {
                  await handleChangePassword();
                  if (!isChangingPassword) {
                    setShowChangePasswordModal(false);
                  }
                }}
              />
              <Button
                title={t('common.cancel')}
                variant="outline"
                onPress={() => {
                  setShowChangePasswordModal(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }
  
  function renderEditInjuryModal() {
    if (!editedProfile) return null;
    
    return (
      <Modal visible={isEditingInjury} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsEditingInjury(false)} />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('editInjury.title')}</Text>
            
            <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 12 }}>
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.injuredHand')}</Text>
                  <View style={{ gap: 8 }}>
                    {options.hands.map((hand) => (
                      <Pressable
                        key={hand.value}
                        style={[
                          styles.handOption,
                          editedProfile.injuredHand === hand.value && styles.handOptionSelected,
                        ]}
                        onPress={() => setEditedProfile({ ...editedProfile, injuredHand: hand.value })}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          {hand.value === 'left' && (
                            <View style={{ transform: [{ scaleX: -1 }] }}>
                              <Hand size={20} color={editedProfile.injuredHand === hand.value ? theme.colors.blue400 : theme.colors.slate400} />
                            </View>
                          )}
                          {hand.value === 'right' && (
                            <Hand size={20} color={editedProfile.injuredHand === hand.value ? theme.colors.blue400 : theme.colors.slate400} />
                          )}
                          {hand.value === 'both' && (
                            <View style={{ flexDirection: 'row', gap: 4 }}>
                              <View style={{ transform: [{ scaleX: -1 }] }}>
                                <Hand size={20} color={editedProfile.injuredHand === hand.value ? theme.colors.blue400 : theme.colors.slate400} />
                              </View>
                              <Hand size={20} color={editedProfile.injuredHand === hand.value ? theme.colors.blue400 : theme.colors.slate400} />
                            </View>
                          )}
                          <Text style={[
                            styles.handOptionText,
                            editedProfile.injuredHand === hand.value && styles.handOptionTextSelected,
                          ]}>
                            {hand.label}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.injuryType')}</Text>
                  <SelectModal
                    label=""
                    placeholder={t('onboarding.selectInjuryType')}
                    value={editedProfile.injuryType as (typeof options.injuryTypes)[number]['value']}
                    options={options.injuryTypes}
                    onChange={(value) => setEditedProfile({ ...editedProfile, injuryType: value })}
                  />
                </View>
                
                <View style={{ gap: 8 }}>
                  <Text style={styles.inputLabel}>{t('onboarding.injuryDate')}</Text>
                  <Pressable
                    style={styles.input}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={{ color: theme.colors.white }}>
                      {editedProfile.injuryDate || t('onboarding.selectDate')}
                    </Text>
                  </Pressable>
                  {showDatePicker && (
                    <DateTimePicker
                      value={editedProfile.injuryDate ? new Date(editedProfile.injuryDate) : new Date()}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(Platform.OS === 'ios');
                        if (selectedDate) {
                          const dateStr = selectedDate.toISOString().split('T')[0];
                          setEditedProfile({ ...editedProfile, injuryDate: dateStr });
                        }
                      }}
                    />
                  )}
                </View>
              </View>
            </ScrollView>
            
            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                title={isSavingProfile ? t('editProfile.saving') : t('editProfile.saveChanges')}
                disabled={isSavingProfile}
                onPress={handleSaveInjury}
              />
              <Button
                title={t('common.cancel')}
                variant="outline"
                onPress={() => setIsEditingInjury(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function InjuredHandRow({ injuredHand }: { injuredHand: string }) {
  const { t } = useTranslation();
  const options = useTranslatedOptions();
  
  const getHandIcon = (hand: string) => {
    if (hand === 'left') {
      return (
        <View style={{ transform: [{ scaleX: -1 }] }}>
          <Hand size={20} color={theme.colors.blue400} />
        </View>
      );
    } else if (hand === 'right') {
      return <Hand size={20} color={theme.colors.blue400} />;
    } else if (hand === 'both') {
      return (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <Hand size={20} color={theme.colors.blue400} />
          </View>
          <Hand size={20} color={theme.colors.blue400} />
        </View>
      );
    }
    return null;
  };

  const handLabel = options.hands.find((h) => h.value === injuredHand)?.label || injuredHand;

  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.rowLabel}>{t('onboarding.injuredHand')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {getHandIcon(injuredHand)}
        <Text style={styles.rowValue}>
          {handLabel}
        </Text>
      </View>
    </View>
  );
}

function DominantHandRow({ dominantHand }: { dominantHand: string }) {
  const { t } = useTranslation();
  const options = useTranslatedOptions();
  
  const getHandIcon = (hand: string) => {
    if (hand === 'left') {
      return (
        <View style={{ transform: [{ scaleX: -1 }] }}>
          <Hand size={20} color={theme.colors.blue400} />
        </View>
      );
    } else if (hand === 'right') {
      return <Hand size={20} color={theme.colors.blue400} />;
    }
    return null;
  };

  const handLabel = options.dominantHands.find((h) => h.value === dominantHand)?.label || dominantHand;

  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.rowLabel}>{t('onboarding.dominantHand')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {getHandIcon(dominantHand)}
        <Text style={styles.rowValue}>
          {handLabel}
        </Text>
      </View>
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
  statusText: {
    color: theme.colors.blue400,
    textAlign: 'center',
    fontSize: theme.fontSize.sm,
  },
  inputLabel: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  input: {
    backgroundColor: theme.colors.slate700,
    borderWidth: 1,
    borderColor: theme.colors.slate600,
    borderRadius: theme.radius.md,
    padding: 12,
    color: theme.colors.white,
    fontSize: theme.fontSize.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  modalContent: {
    backgroundColor: theme.colors.slate800,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 500,
  },
  modalTitle: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
    marginBottom: 16,
  },
  handOption: {
    backgroundColor: theme.colors.slate700,
    borderWidth: 2,
    borderColor: theme.colors.slate600,
    borderRadius: theme.radius.md,
    padding: 12,
  },
  handOptionSelected: {
    borderColor: theme.colors.blue400,
    backgroundColor: theme.colors.slate800,
  },
  handOptionText: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
  },
  handOptionTextSelected: {
    color: theme.colors.white,
  },
});
