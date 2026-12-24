import { describe, expect, it } from 'vitest';
import { calculateDscr, calculateDti, calculateLtvCltv } from './calculators';

describe('calculators', () => {
  it('computes LTV and CLTV from value and liens', () => {
    expect(
      calculateLtvCltv({
        propertyValue: 500000,
        firstLienAmount: 375000,
        otherLienAmount: 25000,
      }),
    ).toEqual({ ltv: 75, cltv: 80 });
  });

  it('computes DTI from income, housing, and other debts', () => {
    expect(
      calculateDti({
        grossMonthlyIncome: 10000,
        proposedHousingPayment: 2800,
        otherMonthlyDebts: 700,
      }),
    ).toBe(35);
  });

  it('computes DSCR as gross rent divided by PITIA', () => {
    expect(calculateDscr({ grossMonthlyRent: 3200, pitia: 2500 })).toBe(1.28);
  });

  it('rejects a zero property value', () => {
    expect(() =>
      calculateLtvCltv({ propertyValue: 0, firstLienAmount: 100000 }),
    ).toThrow(/Property value/);
  });
});
