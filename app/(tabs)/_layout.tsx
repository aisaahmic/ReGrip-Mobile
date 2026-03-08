import { Tabs } from 'expo-router';
import React, { useMemo } from 'react';
import { Activity, TrendingUp, User } from 'lucide-react-native';

import { HapticTab } from '../../components/haptic-tab';
import { theme } from '../../src/config';
import { useTranslation } from '../../src/hooks/useTranslation';
import { useApp } from '../../src/context/AppContext';

export default function TabLayout() {
  const { t } = useTranslation();
  const { language } = useApp();
  
  // Memoize tab options to re-render when language changes
  const tabOptions = useMemo(() => ({
    home: {
      title: t('home.title'),
      tabBarIcon: ({ color }: { color: string }) => <Activity size={24} color={color} />,
    },
    progress: {
      title: t('progress.title'),
      tabBarIcon: ({ color }: { color: string }) => <TrendingUp size={24} color={color} />,
    },
    account: {
      title: t('account.title'),
      tabBarIcon: ({ color }: { color: string }) => <User size={24} color={color} />,
    },
  }), [language, t]);
  
  return (
    <Tabs
      key={language}
      screenOptions={{
        tabBarActiveTintColor: theme.colors.white,
        tabBarInactiveTintColor: theme.colors.slate400,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: theme.colors.slate900,
          borderTopColor: theme.colors.slate700,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={tabOptions.home}
      />
      <Tabs.Screen
        name="explore"
        options={tabOptions.progress}
      />
      <Tabs.Screen
        name="account"
        options={tabOptions.account}
      />
    </Tabs>
  );
}
