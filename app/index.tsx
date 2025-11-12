import { Redirect } from 'expo-router';
import { useUser } from '@/contexts/UserContext';
import { View, ActivityIndicator } from 'react-native';

export default function Index() {
  const { isAuthenticated, isLoading } = useUser();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#FF6B6B" />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/(home)/home" />;
  }

  return <Redirect href="/auth" />;
}
