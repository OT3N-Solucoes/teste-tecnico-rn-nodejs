import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DeliveryStatus } from '../api/types';
import { DeliveryCard } from '../components/DeliveryCard';
import { EarningsCard } from '../components/EarningsCard';
import { StatusTabs } from '../components/StatusTabs';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDeliveries } from '../hooks/useDeliveries';
import { useSession } from '../session/SessionContext';
import { colors, spacing } from '../theme';

export default function DeliveriesScreen() {
  const router = useRouter();
  const { signOut } = useSession();
  const [status, setStatus] = useState<DeliveryStatus>('available');
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 400);
  const { deliveries, total, loading, error } = useDeliveries({ status, q });

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={signOut}>
              <Text style={styles.signOut}>Sair</Text>
            </Pressable>
          ),
        }}
      />
      <EarningsCard />
      <StatusTabs value={status} onChange={setStatus} />
      <TextInput
        accessibilityLabel="Buscar entregas"
        placeholder="Código, cliente ou bairro"
        placeholderTextColor={colors.muted}
        autoCorrect={false}
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.summary}>
        <Text style={styles.muted}>
          {total} {total === 1 ? 'entrega' : 'entregas'}
        </Text>
        {loading && <ActivityIndicator size="small" />}
      </View>
      <FlatList
        data={deliveries}
        keyExtractor={(delivery) => String(delivery.id)}
        renderItem={({ item }) => (
          <DeliveryCard delivery={item} onPress={(id) => router.push(`/deliveries/${id}`)} />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={loading ? undefined : <Text style={styles.empty}>Nenhuma entrega encontrada</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  signOut: { color: colors.primary, fontSize: 16, paddingHorizontal: spacing.sm },
  search: {
    minHeight: 44,
    margin: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.text,
  },
  summary: { flexDirection: 'row', gap: spacing.sm, minHeight: 24, paddingHorizontal: spacing.md },
  muted: { fontSize: 13, color: colors.muted },
  list: { gap: spacing.sm, padding: spacing.md, paddingTop: spacing.sm },
  error: { color: colors.danger, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  empty: { textAlign: 'center', color: colors.muted, padding: spacing.lg },
});
