import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DeliverySummary } from '../api/types';
import { colors, spacing } from '../theme';
import { formatDateTime, formatMoney, STATUS_LABEL } from '../utils/format';

interface Props {
  delivery: DeliverySummary;
  onPress(id: number): void;
}

export function DeliveryCard({ delivery, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={() => onPress(delivery.id)} style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.code}>{delivery.code}</Text>
        <Text style={styles.status}>{STATUS_LABEL[delivery.status]}</Text>
      </View>
      <Text style={styles.customer}>{delivery.customerName}</Text>
      <View style={styles.row}>
        <Text style={styles.muted}>
          {delivery.district} · {delivery.itemsCount} {delivery.itemsCount === 1 ? 'volume' : 'volumes'}
        </Text>
        <Text style={styles.fee}>{formatMoney(delivery.feeCents)}</Text>
      </View>
      <Text style={styles.muted}>Agendada para {formatDateTime(delivery.scheduledFor)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  code: { fontSize: 13, color: colors.muted },
  status: { fontSize: 13, color: colors.primary },
  customer: { fontSize: 16, fontWeight: '600', color: colors.text },
  fee: { fontSize: 15, fontWeight: '600', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
});
