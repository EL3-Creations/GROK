import { evaluateProgram, evaluateScenario } from '../engine/evaluate';
import type {
  EvaluationResult,
  ProgramRules,
  RulesFile,
  Scenario,
} from '../engine/types';

export type FailureBucket =
  | 'LTV'
  | 'FICO'
  | 'Loan amount'
  | 'DSCR/DTI'
  | 'Reserves'
  | 'Property'
  | 'State'
  | 'Credit events'
  | 'Doc type'
  | 'Other';

export const FAILURE_BUCKETS: FailureBucket[] = [
  'LTV',
  'FICO',
  'Loan amount',
  'DSCR/DTI',
  'Reserves',
  'Property',
  'State',
  'Credit events',
  'Doc type',
  'Other',
];

const RULE_BUCKETS: Record<string, FailureBucket> = {
  max_ltv: 'LTV',
  max_cltv: 'LTV',
  ltv_grid: 'LTV',
  subordinate_financing: 'LTV',
  min_fico: 'FICO',
  doc_type_fico: 'FICO',
  occupancy_fico: 'FICO',
  borrower_fico: 'FICO',
  first_time_investor_fico: 'FICO',
  short_term_rental_fico: 'FICO',
  min_loan_amount: 'Loan amount',
  max_loan_amount: 'Loan amount',
  property_loan_amount: 'Loan amount',
  doc_type_loan_amount: 'Loan amount',
  state_loan_amount: 'Loan amount',
  max_dti: 'DSCR/DTI',
  dti_required: 'DSCR/DTI',
  min_dscr: 'DSCR/DTI',
  dscr_required: 'DSCR/DTI',
  borrower_dscr: 'DSCR/DTI',
  reserves: 'Reserves',
  borrower_reserves: 'Reserves',
  property_type: 'Property',
  second_home_units: 'Property',
  borrower_property: 'Property',
  short_term_rental_units: 'Property',
  short_term_rental: 'Property',
  state: 'State',
  locality: 'State',
  credit_event_seasoning: 'Credit events',
  mortgage_lates: 'Credit events',
  doc_type: 'Doc type',
  doc_type_occupancy: 'Doc type',
  doc_type_purpose: 'Doc type',
};

export interface EligibilitySlice {
  name: 'Eligible' | 'Not eligible';
  value: number;
}

export interface ProgramLtvBar {
  programId: string;
  label: string;
  maxLtv: number | null;
  scenarioLtv: number;
  headroom: boolean;
}

export interface FailureBucketCount {
  bucket: FailureBucket;
  count: number;
}

export interface FicoLtvPoint {
  fico: number;
  maxLtv: number | null;
  programName: string | null;
}

export interface DscrCompare {
  grossRent: number;
  pitia: number;
  ratio: number;
  thresholds: number[];
}

export interface PaymentSlice {
  name: string;
  value: number;
}

export interface LtvStack {
  firstLien: number;
  secondLien: number;
  equity: number;
  propertyValue: number;
  ltv: number;
  cltv: number;
}

export function bucketForRule(rule: string): FailureBucket {
  return RULE_BUCKETS[rule] ?? 'Other';
}

export function shortInvestorName(investor: string): string {
  if (investor.startsWith('Aspire')) return 'Aspire';
  if (investor.startsWith('Foundation')) return 'FMC';
  if (investor.includes('MCAN')) return 'MCAN';
  return investor;
}

export function shortProgramLabel(program: Pick<ProgramRules, 'investor' | 'name'>): string {
  const prefix = shortInvestorName(program.investor);
  if (program.name.startsWith(prefix) || program.name.startsWith('FMC')) return program.name;
  return `${prefix} ${program.name}`;
}

export function eligibilityDonut(evaluation: EvaluationResult): EligibilitySlice[] {
  const eligible = evaluation.results.filter((result) => result.status === 'eligible').length;
  return [
    { name: 'Eligible', value: eligible },
    { name: 'Not eligible', value: evaluation.results.length - eligible },
  ];
}

function scenarioRatio(scenario: Scenario, program: ProgramRules): number {
  return program.lienPosition === 2 ? scenario.cltv : scenario.ltv;
}

function probeScenario(scenario: Scenario, program: ProgramRules, ratio: number): Scenario {
  if (program.lienPosition === 2) {
    return { ...scenario, cltv: ratio };
  }
  return { ...scenario, ltv: ratio, cltv: ratio };
}

function ltvRulesFailed(program: ProgramRules, scenario: Scenario): boolean {
  return evaluateProgram(program, scenario).failures.some(
    (failure) =>
      failure.rule === 'max_ltv' || failure.rule === 'max_cltv' || failure.rule === 'ltv_grid',
  );
}

export function programMaxAllowedLtv(program: ProgramRules, scenario: Scenario): number | null {
  let best: number | null = null;
  for (let ratio = 0; ratio <= 100; ratio += 0.5) {
    if (!ltvRulesFailed(program, probeScenario(scenario, program, ratio))) {
      best = ratio;
    }
  }
  return best;
}

export function programLtvBars(
  programs: ProgramRules[],
  scenario: Scenario,
): ProgramLtvBar[] {
  return programs.map((program) => {
    const maxLtv = programMaxAllowedLtv(program, scenario);
    const scenarioLtv = scenarioRatio(scenario, program);
    return {
      programId: program.id,
      label: shortProgramLabel(program),
      maxLtv,
      scenarioLtv,
      headroom: maxLtv != null && maxLtv + 0.001 >= scenarioLtv,
    };
  });
}

export function failureReasonCounts(evaluation: EvaluationResult): FailureBucketCount[] {
  const counts = new Map<FailureBucket, number>(FAILURE_BUCKETS.map((bucket) => [bucket, 0]));
  for (const result of evaluation.results) {
    for (const failure of result.failures) {
      const bucket = bucketForRule(failure.rule);
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
  }
  return FAILURE_BUCKETS.map((bucket) => ({ bucket, count: counts.get(bucket) ?? 0 }));
}

export function ficoLtvSeries(
  scenario: Scenario,
  rules: RulesFile,
  start = 620,
  end = 800,
  step = 20,
): FicoLtvPoint[] {
  const points: FicoLtvPoint[] = [];
  for (let fico = start; fico <= end; fico += step) {
    const probe = { ...scenario, fico };
    const evaluation = evaluateScenario(probe, rules);
    let best: FicoLtvPoint = { fico, maxLtv: null, programName: null };
    for (const result of evaluation.results) {
      if (result.status !== 'eligible') continue;
      const program = rules.programs.find((item) => item.id === result.programId);
      if (!program) continue;
      const maxLtv = programMaxAllowedLtv(program, probe);
      if (maxLtv == null) continue;
      if (best.maxLtv == null || maxLtv > best.maxLtv) {
        best = { fico, maxLtv, programName: shortProgramLabel(program) };
      }
    }
    points.push(best);
  }
  return points;
}

export function dscrCompare(grossRent: number, pitia: number): DscrCompare {
  const ratio = pitia > 0 ? Math.round((grossRent / pitia) * 100) / 100 : 0;
  return {
    grossRent,
    pitia,
    ratio,
    thresholds: [1, 0.75],
  };
}

export function paymentBreakdown(parts: {
  principalAndInterest: number;
  taxes: number;
  insurance: number;
  hoa: number;
}): PaymentSlice[] {
  return [
    { name: 'Principal & interest', value: Math.max(0, parts.principalAndInterest) },
    { name: 'Taxes', value: Math.max(0, parts.taxes) },
    { name: 'Insurance', value: Math.max(0, parts.insurance) },
    { name: 'HOA', value: Math.max(0, parts.hoa) },
  ];
}

export function paymentTotal(slices: PaymentSlice[]): number {
  return slices.reduce((sum, slice) => sum + slice.value, 0);
}

export function ltvStack(propertyValue: number, firstLien: number, secondLien: number): LtvStack {
  const equity = Math.max(0, propertyValue - firstLien - secondLien);
  const ltv = propertyValue > 0 ? Math.round((firstLien / propertyValue) * 10000) / 100 : 0;
  const cltv =
    propertyValue > 0
      ? Math.round(((firstLien + secondLien) / propertyValue) * 10000) / 100
      : 0;
  return {
    firstLien: Math.max(0, firstLien),
    secondLien: Math.max(0, secondLien),
    equity,
    propertyValue,
    ltv,
    cltv,
  };
}
