import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Providers } from '@/components/Providers';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Providers>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#fef7fb' },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="modal/tryon-result"
            options={{ presentation: 'modal', headerShown: false }}
          />
        </Stack>
        <StatusBar style="dark" />
      </Providers>
    </GestureHandlerRootView>
  );
}
