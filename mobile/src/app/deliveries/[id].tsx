import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { acceptDelivery, getDelivery, startDelivery } from '../../api/endpoints';
import type { DeliveryDetail } from '../../api/types';
import { Button } from '../../components/Button';
import { colors, spacing } from '../../theme';
import { formatDateTime, formatMoney, STATUS_LABEL } from '../../utils/format';

export default function DeliveryDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const [delivery, setDelivery] = useState<DeliveryDetail | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    getDelivery(id)
      .then((result) => current && setDelivery(result))
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [id]);

  async function run(action: (id: number) => Promise<DeliveryDetail>) {
    setSubmitting(true);
    setError(null);
    try {
      setDelivery(await action(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a ação');
    } finally {
      setSubmitting(false);
    }
  }

  if (!delivery) {
    return (
      <View style={styles.center}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator />}
      </View>
    );
  }

  const { customer } = delivery;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.muted}>{delivery.code}</Text>
        <Text style={styles.title}>{customer.name}</Text>
        <Text style={styles.text}>{STATUS_LABEL[delivery.status]}</Text>
        <Text style={styles.text}>{formatMoney(delivery.feeCents)}</Text>
        <Text style={styles.muted}>Agendada para {formatDateTime(delivery.scheduledFor)}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Endereço</Text>
        <Text style={styles.text}>{customer.address ?? customer.district}</Text>
        {customer.phone && <Text style={styles.text}>{customer.phone}</Text>}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Itens</Text>
        {delivery.items.map((item) => (
          <Text key={item.id} style={styles.text}>
            {item.quantity}× {item.description}
          </Text>
        ))}
      </View>

      {delivery.deliveredAt && (
        <View style={styles.section}>
          <Text style={styles.heading}>Entregue</Text>
          <Text style={styles.text}>
            {formatDateTime(delivery.deliveredAt)} · recebido por {delivery.recipientName}
          </Text>
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}
      {delivery.status === 'available' && (
        <Button title="Aceitar entrega" loading={submitting} onPress={() => run(acceptDelivery)} />
      )}
      {delivery.status === 'accepted' && (
        <Button title="Iniciar rota" loading={submitting} onPress={() => run(startDelivery)} />
      )}
      {delivery.status === 'in_transit' && (
        <Text style={styles.muted}>A confirmação de entrega ainda é feita por telefone com a central.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.md, padding: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  section: { gap: spacing.xs, padding: spacing.md, borderRadius: 8, backgroundColor: colors.surface },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  heading: { fontSize: 14, fontWeight: '600', color: colors.muted },
  text: { fontSize: 16, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  error: { color: colors.danger },
});
