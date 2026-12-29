import { minorToDecimal } from './money';
import { computeShares } from './split';
import type { Expense, Group } from './types';

function cell(text: string): string {
  // Quoting alone doesn't stop spreadsheets interpreting a name or title as a formula.
  const value = /^\s*[=+@-]/.test(text) ? "'" + text : text;
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Same local calendar day and member order as the expense screen. */
export function groupCsv(group: Group, expenses: readonly Expense[]): string {
  const { members, currency } = group;
  const order = members.map((m) => m.id);
  const names = new Map(members.map((m) => [m.id, m.name]));
  const rows = [['Date', 'Description', 'Payer', `Amount (${currency})`, ...members.map((m) => m.name)]];

  for (const e of expenses) {
    if (e.groupId !== group.id || e.deleted || e.kind !== 'expense') continue;
    const d = new Date(e.date);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const shares = computeShares(e.amount, e.split, order);
    rows.push([
      day,
      e.title,
      names.get(e.payerId) ?? '?',
      minorToDecimal(e.amount, currency),
      ...order.map((id) => minorToDecimal(shares.get(id) ?? 0, currency)),
    ]);
  }
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
