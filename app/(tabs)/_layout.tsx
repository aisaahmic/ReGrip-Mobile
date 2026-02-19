import { Tabs } from 'expo-router';
import React from 'react';
import { Activity, TrendingUp, User } from 'lucide-react-native';

import { HapticTab } from '../../components/haptic-tab';
import { theme } from '../../src/config';

export default function TabLayout() {
  return (
    <Tabs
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
        options={{
          title: "Today's Exercise",
          tabBarIcon: ({ color }) => <Activity size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Progress',
          tabBarIcon: ({ color }) => <TrendingUp size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color }) => <User size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
