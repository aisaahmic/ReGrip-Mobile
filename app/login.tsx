import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Activity } from 'lucide-react-native';

import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { APP_NAME, theme } from '../src/config';
import { routes } from '../src/config/routes';
import { useApp } from '../src/context/AppContext';
import { auth, db } from '../src/firebase';
import { useTranslation } from '../src/hooks/useTranslation';

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { login } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const formValid = email.trim() && password.trim();

  const getFirebaseErrorMessage = (error: any): string => {
    const code = error?.code || '';
    
    // Firebase Auth error codes
    if (code === 'auth/invalid-email') return t('auth.errors.invalidEmail');
    if (code === 'auth/user-disabled') return t('auth.errors.userDisabled');
    if (code === 'auth/user-not-found') return t('auth.errors.userNotFound');
    if (code === 'auth/wrong-password') return t('auth.errors.wrongPassword');
    if (code === 'auth/invalid-credential') return t('auth.errors.invalidCredential');
    if (code === 'auth/too-many-requests') return t('auth.errors.tooManyRequests');
    if (code === 'auth/network-request-failed') return t('auth.errors.networkError');
    
    // Generic fallback
    return t('auth.errors.loginFailed');
  };

  const deriveNameFromEmail = (rawEmail: string) => {
    const localPart = rawEmail.split('@')[0] ?? '';
    const normalized = localPart.replace(/[._-]+/g, ' ').trim();
    if (!normalized) return 'User';
    return normalized
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  const handleLogin = async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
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
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const nameFromAuth = cred.user.displayName?.trim();
      const displayName = nameFromAuth ? nameFromAuth : deriveNameFromEmail(trimmedEmail);

      login(displayName, trimmedEmail, password, cred.user.uid);
      
      // Wait for Firestore profile data to load before navigating
      const userDocRef = doc(db, 'users', cred.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        const data = userDoc.data();
        const onboardingCompleted = Boolean(data?.onboardingCompleted);
        
        if (onboardingCompleted) {
          router.replace('/(tabs)');
        } else {
          router.replace(routes.onboarding);
        }
      } else {
        router.replace(routes.onboarding);
      }
    } catch (e: any) {
      setError(getFirebaseErrorMessage(e));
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
              <Text style={styles.title}>{t('auth.loginTitle')}</Text>
              <Text style={styles.subtitle}>{t('auth.loginSubtitle')}</Text>
            </View>
          </CardHeader>
          <CardContent style={styles.content}>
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
              title={t('common.login')}
              onPress={handleLogin}
              disabled={!formValid || isSubmitting}
              style={styles.primaryBtn}
            />

            <Button
              title={t('auth.noAccount')}
              variant="ghost"
              onPress={() => router.replace(routes.signUp)}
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
