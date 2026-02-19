import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useApp } from '../src/context/AppContext';
import { routes } from '../src/config/routes';

export default function Index() {
  const { isInitializing, isLoggedIn, hasCompletedOnboarding, hasConnectedDevice } = useApp();

  if (isInitializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!isLoggedIn) {
    return <Redirect href={routes.login} />;
  }

  if (!hasCompletedOnboarding) {
    return <Redirect href={routes.onboarding} />;
  }

  if (!hasConnectedDevice) {
    return <Redirect href={routes.deviceConnect} />;
  }

  return <Redirect href={routes.tabs} />;
}
