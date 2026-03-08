import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Activity } from 'lucide-react-native';

import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { APP_NAME, theme } from '../src/config';
import { routes } from '../src/config/routes';
import { useApp } from '../src/context/AppContext';
import { auth, db } from '../src/firebase';
import { useTranslation } from '../src/hooks/useTranslation';

export default function SignUpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { login } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const formValid = name.trim().length > 0 && emailValid && password.length > 0;

  const getFirebaseErrorMessage = (error: any): string => {
    const code = error?.code || '';
    const message = error?.message || '';
    
    // Firebase Auth error codes
    if (code === 'auth/email-already-in-use') return t('auth.errors.emailInUse');
    if (code === 'auth/invalid-email') return t('auth.errors.invalidEmail');
    if (code === 'auth/operation-not-allowed') return t('auth.errors.operationNotAllowed');
    if (code === 'auth/weak-password') return t('auth.errors.weakPassword');
    if (code === 'auth/network-request-failed') return t('auth.errors.networkError');
    
    // Firestore permission errors
    if (code.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
      return t('auth.errors.profileCreationFailed');
    }
    
    // Generic fallback
    return t('auth.errors.signUpFailed');
  };

  const handleSignUp = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setError('Please fill in all fields.');
      return;
    }

    if (!emailValid) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);

      try {
        await updateProfile(cred.user, { displayName: trimmedName });
      } catch {
        // ignore
      }

      try {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          {
            name: trimmedName,
            email: trimmedEmail,
            onboardingCompleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (writeErr: any) {
        throw writeErr;
      }

      login(trimmedName, trimmedEmail, password, cred.user.uid);
      router.replace(routes.onboarding);
    } catch (e: any) {
      setError(getFirebaseErrorMessage(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Card style={styles.card}>
          <CardHeader>
            <View style={styles.header}>
              <View style={styles.logoRow}>
                <Activity size={40} color={theme.colors.blue400} />
                <Text style={styles.appName}>{APP_NAME}</Text>
              </View>
              <Text style={styles.title}>{t('auth.signUpTitle')}</Text>
              <Text style={styles.subtitle}>{t('auth.signUpSubtitle')}</Text>
            </View>
          </CardHeader>
          <CardContent style={styles.content}>
            <Text style={styles.label}>{t('common.name')}</Text>
            <TextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (error) setError('');
              }}
              placeholder={t('onboarding.namePlaceholder')}
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
              autoCapitalize="words"
            />

            <Text style={styles.label}>{t('common.email')}</Text>
            <TextInput
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (error) setError('');
              }}
              placeholder={t('auth.emailPlaceholder')}
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>{t('common.password')}</Text>
            <TextInput
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (error) setError('');
              }}
              placeholder={t('auth.passwordPlaceholder')}
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Button
              title={t('common.signUp')}
              onPress={handleSignUp}
              disabled={!formValid || isSubmitting}
              style={styles.primaryBtn}
            />

            <Button
              title={t('auth.haveAccount')}
              variant="ghost"
              onPress={() => router.replace(routes.login)}
              style={styles.secondaryBtn}
            />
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
  header: {
    gap: 8,
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appName: {
    color: theme.colors.white,
    fontSize: 40,
    fontWeight: '800',
  },
  title: {
    color: theme.colors.white,
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
    marginTop: 6,
  },
  subtitle: {
    color: theme.colors.slate400,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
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
  },
  primaryBtn: {
    marginTop: theme.spacing.sm,
  },
  secondaryBtn: {
    marginTop: 4,
  },
  errorText: {
    color: theme.colors.red400,
    marginTop: 4,
  },
});
