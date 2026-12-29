import { describe, expect, it } from 'vitest';
import { groupCsv } from '../src/core/csv';
import type { Expense, Group } from '../src/core/types';

const group: Group = {
  id: 'g', name: 'Trip', currency: 'INR', createdAt: 0, updatedAt: 0,
  members: ['Ana', 'Bo', 'Cy'].map((name) => ({ id: name[0]!, name, updatedAt: 0 })),
};
const meal: Expense = {
  id: 'e', groupId: 'g', kind: 'expense', title: 'Lunch', amount: 100, payerId: 'B',
  split: { method: 'equal', participants: ['C', 'B', 'A'] },
  date: new Date(2026, 0, 2, 0, 5).getTime(), createdAt: 0, updatedAt: 0,
};

describe('groupCsv', () => {
  it('keeps the local date and assigns the extra paise in member order', () => {
    expect(groupCsv(group, [meal])).toBe(
      'Date,Description,Payer,Amount (INR),Ana,Bo,Cy\r\n2026-01-02,Lunch,Bo,1.00,0.34,0.33,0.33\r\n',
    );
  });

  it('exports only live expenses from this group', () => {
    expect(groupCsv(group, [{ ...meal, deleted: true }, { ...meal, kind: 'payment' }, { ...meal, groupId: 'other' }]))
      .toBe('Date,Description,Payer,Amount (INR),Ana,Bo,Cy\r\n');
  });

  it('handles zero-decimal currencies, weighted and exact splits and nonparticipants', () => {
    const csv = groupCsv({ ...group, currency: 'JPY' }, [
      { ...meal, split: { method: 'shares', values: { A: 1, C: 2 } } },
      { ...meal, split: { method: 'exact', values: { B: 100 } } },
      { ...meal, split: { method: 'percent', values: { A: 1250, B: 8750 } } },
    ]);
    expect(csv.split('\r\n').slice(1, 4)).toEqual([
      '2026-01-02,Lunch,Bo,100,33,0,67',
      '2026-01-02,Lunch,Bo,100,0,100,0',
      '2026-01-02,Lunch,Bo,100,13,87,0',
    ]);
  });

  it('quotes CSV delimiters and protects text cells from formula interpretation', () => {
    const members = group.members.map((m) => (m.id === 'B' ? { ...m, name: '=1+2' } : m));
    const csv = groupCsv({ ...group, members }, [{ ...meal, title: ' +Tea, "hot"\n☕' }]);
    expect(csv).toContain("Ana,'=1+2,Cy\r\n");
    expect(csv).toContain(`,"' +Tea, ""hot""\n☕",'=1+2,1.00,`);
  });
});
