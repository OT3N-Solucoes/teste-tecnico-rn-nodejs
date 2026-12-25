import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider, useSession } from '../session/SessionContext';
import { colors } from '../theme';

function Navigator() {
  const { driver, loading } = useSession();
  if (loading) return null;

  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Voltar',
        headerTransparent: false,
        headerStyle: { backgroundColor: colors.surface },
      }}
    >
      <Stack.Protected guard={driver !== null}>
        <Stack.Screen name="index" options={{ title: 'Entregas' }} />
        <Stack.Screen name="deliveries/[id]" options={{ title: 'Detalhe da entrega' }} />
      </Stack.Protected>
      <Stack.Protected guard={driver === null}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Navigator />
    </SessionProvider>
  );
}
