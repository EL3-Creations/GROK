import type {
  BorrowerResidency,
  CreditEventKind,
  DocType,
  LoanPurpose,
  MortgageLates,
  Occupancy,
  PropertyType,
} from './types';

export const PURPOSE_LABELS: Record<LoanPurpose, string> = {
  purchase: 'purchase',
  rate_term_refi: 'rate-term refinance',
  cash_out_refi: 'cash-out refinance',
};

export const OCCUPANCY_LABELS: Record<Occupancy, string> = {
  primary: 'primary',
  second_home: 'second home',
  investment: 'investment',
};

export const PROPERTY_LABELS: Record<PropertyType, string> = {
  sfr: 'SFR',
  pud: 'PUD',
  condo_warrantable: 'warrantable condo',
  condo_nonwarrantable: 'non-warrantable condo',
  condotel: 'condotel',
  two_unit: '2-unit',
  three_four_unit: '3-4 unit',
  five_eight_unit: '5-8 unit',
  manufactured: 'manufactured home',
  coop: 'co-op',
};

export const DOC_LABELS: Record<DocType, string> = {
  full_doc: 'full doc',
  bank_statement: 'bank statement',
  pnl: 'P&L',
  asset_depletion: 'asset depletion',
  asset_utilization: 'asset utilization',
  wvoe: 'written VOE',
  form_1099: '1099',
  dscr: 'DSCR',
  dscr_no_ratio: 'DSCR no-ratio',
};

export const LATE_LABELS: Record<MortgageLates, string> = {
  none: 'no mortgage lates',
  '1x30x12': '1x30x12',
  '2x30x12': '2x30x12',
  '1x60x12': '1x60x12',
  '1x90x12': '1x90x12',
  worse: 'worse than 1x90x12',
};

export const RESIDENCY_LABELS: Record<BorrowerResidency, string> = {
  us_citizen: 'US citizen',
  permanent_resident: 'permanent resident',
  non_permanent_resident: 'non-permanent resident',
  foreign_national: 'foreign national',
};

export const EVENT_LABELS: Record<CreditEventKind, string> = {
  bankruptcy: 'bankruptcy',
  foreclosure: 'foreclosure',
  short_sale: 'short sale',
  deed_in_lieu: 'deed-in-lieu',
};

export function formatPct(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}%`;
}

export function formatMoney(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function unitCount(propertyType: PropertyType): { min: number; max: number } {
  switch (propertyType) {
    case 'two_unit':
      return { min: 2, max: 2 };
    case 'three_four_unit':
      return { min: 3, max: 4 };
    case 'five_eight_unit':
      return { min: 5, max: 8 };
    default:
      return { min: 1, max: 1 };
  }
}

export function propertyGroupFor(propertyType: PropertyType): '1_unit' | '2_4' | '5_8' {
  const units = unitCount(propertyType);
  if (units.max >= 5) return '5_8';
  if (units.min >= 2) return '2_4';
  return '1_unit';
}

export function rowMatchesPropertyGroup(
  group: '1_unit' | '1_4' | '2_4' | '5_8' | undefined,
  propertyType: PropertyType,
): boolean {
  if (!group) return true;
  const actual = propertyGroupFor(propertyType);
  if (group === '1_4') return actual === '1_unit' || actual === '2_4';
  return group === actual;
}
