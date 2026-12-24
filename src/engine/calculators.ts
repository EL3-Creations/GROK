export interface LtvInputs {
  propertyValue: number;
  firstLienAmount: number;
  otherLienAmount?: number;
}

export interface LtvResult {
  ltv: number;
  cltv: number;
}

export interface DtiInputs {
  grossMonthlyIncome: number;
  proposedHousingPayment: number;
  otherMonthlyDebts: number;
}

export interface DscrInputs {
  grossMonthlyRent: number;
  pitia: number;
}

function assertPositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a number greater than 0`);
  }
}

function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a number 0 or greater`);
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateLtvCltv(inputs: LtvInputs): LtvResult {
  assertPositive(inputs.propertyValue, 'Property value');
  assertPositive(inputs.firstLienAmount, 'First lien amount');
  const other = inputs.otherLienAmount ?? 0;
  assertNonNegative(other, 'Other lien amount');
  const ltv = round2((inputs.firstLienAmount / inputs.propertyValue) * 100);
  const cltv = round2(
    ((inputs.firstLienAmount + other) / inputs.propertyValue) * 100,
  );
  return { ltv, cltv };
}

export function calculateDti(inputs: DtiInputs): number {
  assertPositive(inputs.grossMonthlyIncome, 'Gross monthly income');
  assertNonNegative(inputs.proposedHousingPayment, 'Proposed housing payment');
  assertNonNegative(inputs.otherMonthlyDebts, 'Other monthly debts');
  return round2(
    ((inputs.proposedHousingPayment + inputs.otherMonthlyDebts) /
      inputs.grossMonthlyIncome) *
      100,
  );
}

export function calculateDscr(inputs: DscrInputs): number {
  assertPositive(inputs.pitia, 'PITIA');
  assertNonNegative(inputs.grossMonthlyRent, 'Gross monthly rent');
  return round2(inputs.grossMonthlyRent / inputs.pitia);
}
