import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DeliveryStatus } from '../api/types';
import { colors } from '../theme';

const TABS: { status: DeliveryStatus; label: string }[] = [
  { status: 'available', label: 'Disponíveis' },
  { status: 'accepted', label: 'Aceitas' },
  { status: 'in_transit', label: 'Em rota' },
  { status: 'delivered', label: 'Concluídas' },
];

interface Props {
  value: DeliveryStatus;
  onChange(status: DeliveryStatus): void;
}

export function StatusTabs({ value, onChange }: Props) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const selected = tab.status === value;
        return (
          <Pressable
            key={tab.status}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.status)}
            style={[styles.tab, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  selected: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  label: { fontSize: 13, color: colors.muted },
  selectedLabel: { color: colors.primary, fontWeight: '600' },
});
