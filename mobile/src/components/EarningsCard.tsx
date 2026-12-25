import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getEarnings } from '../api/endpoints';
import type { Earnings } from '../api/types';
import { colors, spacing } from '../theme';
import { addDays, formatDay, formatMoney } from '../utils/format';

export function EarningsCard() {
  const [date, setDate] = useState<string>();
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    getEarnings(date)
      .then((result) => {
        if (!current) return;
        setEarnings(result);
        setFailed(false);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [date]);

  if (!earnings) {
    return <Text style={styles.placeholder}>{failed ? 'Ganhos indisponíveis' : 'Carregando ganhos…'}</Text>;
  }

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dia anterior"
        hitSlop={12}
        onPress={() => setDate(addDays(earnings.date, -1))}
      >
        <Text style={styles.arrow}>‹</Text>
      </Pressable>
      <View style={styles.center}>
        <Text style={styles.muted}>Ganhos em {formatDay(earnings.date)}</Text>
        <Text style={styles.total}>{formatMoney(earnings.totalCents)}</Text>
        <Text style={styles.muted}>
          {earnings.deliveriesCount} {earnings.deliveriesCount === 1 ? 'entrega concluída' : 'entregas concluídas'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próximo dia"
        hitSlop={12}
        onPress={() => setDate(addDays(earnings.date, 1))}
      >
        <Text style={styles.arrow}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  arrow: { fontSize: 28, color: colors.primary, paddingHorizontal: spacing.sm },
  muted: { fontSize: 13, color: colors.muted },
  total: { fontSize: 24, fontWeight: '700', color: colors.text },
  placeholder: { padding: spacing.lg, textAlign: 'center', color: colors.muted, backgroundColor: colors.surface },
});
