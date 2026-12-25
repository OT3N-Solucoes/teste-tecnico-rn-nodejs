import { addDays, formatMoney } from '../src/utils/format';

test('formata centavos em reais', () => {
  expect(formatMoney(123456)).toBe('R$ 1.234,56');
  expect(formatMoney(0)).toBe('R$ 0,00');
});

test('soma dias atravessando a virada do mês', () => {
  expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
});
