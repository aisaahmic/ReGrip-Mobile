import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Activity } from 'lucide-react-native';

import { signInWithEmailAndPassword } from 'firebase/auth';

import { GradientBackground } from '../src/components/layout/GradientBackground';
import { Button } from '../src/components/ui/Button';
import { Card, CardContent, CardHeader } from '../src/components/ui/Card';
import { APP_NAME, theme } from '../src/config';
import { routes } from '../src/config/routes';
import { useApp } from '../src/context/AppContext';
import { auth } from '../src/firebase';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const formValid = emailValid && password.length > 0;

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
      router.replace(routes.onboarding);
    } catch (e: any) {
      const message = typeof e?.message === 'string' ? e.message : 'Login failed. Please try again.';
      setError(message);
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
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Login to continue your rehabilitation journey</Text>
            </View>
          </CardHeader>
          <CardContent style={styles.content}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (error) setError('');
              }}
              placeholder="your@email.com"
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (error) setError('');
              }}
              placeholder="••••••••"
              placeholderTextColor={theme.colors.slate400}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Button
              title="Login"
              onPress={handleLogin}
              disabled={!formValid || isSubmitting}
              style={styles.primaryBtn}
            />

            <Button
              title="No account? Sign Up"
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
