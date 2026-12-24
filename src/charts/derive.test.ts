import { describe, expect, it } from 'vitest';
import { evaluateScenario } from '../engine/evaluate';
import { loadSampleRules } from '../engine/loadSampleRules';
import type { Scenario } from '../engine/types';
import {
  bucketForRule,
  dscrCompare,
  eligibilityDonut,
  failureReasonCounts,
  ficoLtvSeries,
  ltvStack,
  paymentBreakdown,
  paymentTotal,
  programLtvBars,
  programMaxAllowedLtv,
  shortProgramLabel,
} from './derive';

const rules = loadSampleRules();

function scenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    loanPurpose: 'purchase',
    occupancy: 'primary',
    propertyType: 'sfr',
    state: 'TX',
    city: 'Austin',
    loanAmount: 450000,
    fico: 740,
    ltv: 75,
    cltv: 75,
    dti: 38,
    dscr: null,
    docType: 'full_doc',
    reservesMonths: 6,
    bankruptcyMonths: null,
    foreclosureMonths: null,
    shortSaleMonths: null,
    deedInLieuMonths: null,
    mortgageLates: 'none',
    firstTimeHomebuyer: false,
    firstTimeInvestor: false,
    shortTermRental: false,
    lienPosition: 1,
    borrowerResidency: 'us_citizen',
    ...overrides,
  };
}

describe('chart derivation', () => {
  it('counts eligible and not eligible programs from an engine run', () => {
    const evaluation = evaluateScenario(scenario(), rules);
    const slices = eligibilityDonut(evaluation);
    expect(slices[0].value + slices[1].value).toBe(evaluation.results.length);
    expect(slices[0].value).toBe(
      evaluation.results.filter((result) => result.status === 'eligible').length,
    );
  });

  it('maps engine rule ids onto the requested failure buckets', () => {
    expect(bucketForRule('max_ltv')).toBe('LTV');
    expect(bucketForRule('min_fico')).toBe('FICO');
    expect(bucketForRule('max_loan_amount')).toBe('Loan amount');
    expect(bucketForRule('min_dscr')).toBe('DSCR/DTI');
    expect(bucketForRule('reserves')).toBe('Reserves');
    expect(bucketForRule('property_type')).toBe('Property');
    expect(bucketForRule('state')).toBe('State');
    expect(bucketForRule('credit_event_seasoning')).toBe('Credit events');
    expect(bucketForRule('doc_type')).toBe('Doc type');
  });

  it('counts failure reasons from the current evaluation', () => {
    const evaluation = evaluateScenario(scenario(), rules);
    const counts = failureReasonCounts(evaluation);
    const total = counts.reduce((sum, item) => sum + item.count, 0);
    const failureTotal = evaluation.results.reduce(
      (sum, result) => sum + result.failures.length,
      0,
    );
    expect(total).toBe(failureTotal);
    expect(counts.find((item) => item.bucket === 'Doc type')?.count).toBeGreaterThan(0);
  });

  it('derives Aspire Expanded Full Doc max LTV from the engine, not a hardcoded chart value', () => {
    const program = rules.programs.find((item) => item.id === 'aspire-expanded-full-doc');
    if (!program) throw new Error('missing program');
    expect(programMaxAllowedLtv(program, scenario())).toBe(90);
  });

  it('marks LTV headroom against the scenario LTV', () => {
    const bars = programLtvBars(rules.programs, scenario({ ltv: 75, cltv: 75 }));
    const aspire = bars.find((bar) => bar.programId === 'aspire-expanded-full-doc');
    expect(aspire?.maxLtv).toBe(90);
    expect(aspire?.headroom).toBe(true);
    const short = programLtvBars(rules.programs, scenario({ ltv: 95, cltv: 95 })).find(
      (bar) => bar.programId === 'aspire-expanded-full-doc',
    );
    expect(short?.headroom).toBe(false);
  });

  it('labels programs with a short investor prefix and marks missing grids as n/a', () => {
    const bars = programLtvBars(rules.programs, scenario());
    expect(bars.find((bar) => bar.programId === 'aspire-dscr')?.label).toBe('Aspire DSCR');
    expect(bars.find((bar) => bar.programId === 'mcan-prime')?.label).toBe('MCAN Prime');
    expect(bars.find((bar) => bar.programId === 'mcan-investor-dscr')?.label).toBe(
      'MCAN Investor DSCR',
    );
    expect(bars.find((bar) => bar.programId === 'aspire-dscr')?.maxLtv).toBeNull();
    expect(
      shortProgramLabel({ investor: 'Aspire (Redwood Trust)', name: 'Expanded Full Doc' }),
    ).toBe('Aspire Expanded Full Doc');
  });

  it('builds a FICO what-if series by re-running the engine', () => {
    const series = ficoLtvSeries(scenario(), rules);
    expect(series.map((point) => point.fico)).toEqual([
      620, 640, 660, 680, 700, 720, 740, 760, 780, 800,
    ]);
    const at740 = series.find((point) => point.fico === 740);
    expect(at740?.maxLtv).toBe(90);
    expect(at740?.programName).toBeTruthy();
  });

  it('derives DSCR comparison values from rent and PITIA', () => {
    expect(dscrCompare(3600, 2800)).toEqual({
      grossRent: 3600,
      pitia: 2800,
      ratio: 1.29,
      thresholds: [1, 0.75],
    });
  });

  it('builds a payment breakdown from calculator inputs', () => {
    const slices = paymentBreakdown({
      principalAndInterest: 2100,
      taxes: 400,
      insurance: 150,
      hoa: 50,
    });
    expect(paymentTotal(slices)).toBe(2700);
  });

  it('stacks first lien, second lien, and equity against property value', () => {
    expect(ltvStack(500000, 400000, 25000)).toEqual({
      firstLien: 400000,
      secondLien: 25000,
      equity: 75000,
      propertyValue: 500000,
      ltv: 80,
      cltv: 85,
    });
  });
});
