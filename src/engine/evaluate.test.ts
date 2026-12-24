import { describe, expect, it } from 'vitest';
import { evaluateProgram, evaluateScenario } from './evaluate';
import { loadSampleRules } from './loadSampleRules';
import type { ProgramResult, Scenario } from './types';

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

function resultFor(id: string, input: Scenario): ProgramResult {
  const program = rules.programs.find((item) => item.id === id);
  if (!program) throw new Error(`Missing program ${id}`);
  return evaluateProgram(program, input);
}

function messages(result: ProgramResult): string {
  return result.failures.map((failure) => failure.message).join(' | ');
}

describe('sample rules file', () => {
  it('is marked as sample data and includes library notes', () => {
    expect(rules.meta.sample).toBe(true);
    expect(rules.meta.disclaimer).toMatch(/SAMPLE DATA/);
    expect(rules.notes.some((note) => note.id === 'fmc-7-superseded')).toBe(true);
    expect(rules.notes.some((note) => note.id === 'fmc-15-str-conflict')).toBe(true);
    expect(rules.programs.length).toBeGreaterThanOrEqual(10);
  });
});

describe('evaluateScenario', () => {
  it('returns a result for every modeled program', () => {
    const evaluation = evaluateScenario(scenario(), rules);
    expect(evaluation.results).toHaveLength(rules.programs.length);
    expect(evaluation.results.every((item) => item.status === 'eligible' || item.status === 'not_eligible')).toBe(
      true,
    );
  });
});

describe('Aspire Expanded Full Doc', () => {
  it('passes a clean primary purchase', () => {
    const result = resultFor('aspire-expanded-full-doc', scenario());
    expect(result.status).toBe('eligible');
    expect(result.failures).toEqual([]);
  });

  it('fails cash-out investment at 680 FICO when LTV is 75%', () => {
    const result = resultFor(
      'aspire-expanded-full-doc',
      scenario({
        loanPurpose: 'cash_out_refi',
        occupancy: 'investment',
        fico: 680,
        ltv: 75,
        cltv: 75,
        dti: 40,
        loanAmount: 400000,
        reservesMonths: 6,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toContain(
      'Max LTV for cash-out refinance investment at 680 FICO is 70%; scenario is 75%',
    );
    expect(result.failures[0]?.citation.document).toMatch(/Aspire Expanded Matrix/);
    expect(result.failures.some((failure) => failure.citation.page === '1')).toBe(true);
  });

  it('fails when DTI exceeds the first-time homebuyer cap', () => {
    const result = resultFor(
      'aspire-expanded-full-doc',
      scenario({ firstTimeHomebuyer: true, dti: 52 }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toContain('Max DTI for a first-time homebuyer is 50%; scenario is 52%');
  });

  it('fails a recent bankruptcy', () => {
    const result = resultFor(
      'aspire-expanded-full-doc',
      scenario({ bankruptcyMonths: 18 }),
    );
    expect(messages(result)).toContain(
      'bankruptcy seasoning is 18 months; program requires 24 months',
    );
  });
});

describe('Aspire Expanded Alt Doc', () => {
  it('passes a bank-statement primary purchase', () => {
    const result = resultFor(
      'aspire-expanded-alt-doc',
      scenario({ docType: 'bank_statement' }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails P&L when FICO is below 700', () => {
    const result = resultFor(
      'aspire-expanded-alt-doc',
      scenario({ docType: 'pnl', fico: 680, ltv: 70, cltv: 70 }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toContain('P&L min FICO is 700; scenario is 680');
  });
});

describe('Aspire DSCR', () => {
  const dscrBase = scenario({
    occupancy: 'investment',
    docType: 'dscr',
    dti: null,
    dscr: 1.15,
    ltv: 75,
    cltv: 75,
    fico: 720,
    loanAmount: 600000,
    reservesMonths: 3,
  });

  it('passes a 1.15 DSCR investment purchase', () => {
    const result = resultFor('aspire-dscr', dscrBase);
    expect(result.status).toBe('eligible');
  });

  it('fails when DSCR is below the 0.75 floor', () => {
    const result = resultFor('aspire-dscr', { ...dscrBase, dscr: 0.7 });
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toContain('Min DSCR is 0.75; scenario is 0.70');
  });

  it('passes cash-out at 680 FICO and 75% LTV on the corrected grid', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        loanPurpose: 'cash_out_refi',
        fico: 680,
        ltv: 75,
        cltv: 75,
      }),
    );
    expect(result.status).toBe('eligible');
  });

  it('passes a $2.8M 700 FICO purchase at 75% LTV', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        fico: 700,
        loanAmount: 2800000,
        ltv: 75,
        cltv: 75,
        reservesMonths: 9,
      }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails a $2.8M 680 FICO purchase because that cell is n/a', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        fico: 680,
        loanAmount: 2800000,
        ltv: 70,
        cltv: 70,
        reservesMonths: 9,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toMatch(/purchase investment at 680 FICO is n\/a/);
  });

  it('passes a DSCR 0.80 $2M purchase at 60% LTV for 720 FICO', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        fico: 720,
        dscr: 0.8,
        loanAmount: 2000000,
        ltv: 60,
        cltv: 60,
        reservesMonths: 6,
      }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails a DSCR 0.80 $2M purchase above the 60% cell', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        fico: 720,
        dscr: 0.8,
        loanAmount: 2000000,
        ltv: 61,
        cltv: 61,
        reservesMonths: 6,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toContain(
      'Max LTV for purchase investment at 720 FICO is 60%; scenario is 61%',
    );
  });

  it('fails a foreign-national purchase above the 65% CLTV cap', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({
        ...dscrBase,
        borrowerResidency: 'foreign_national',
        ltv: 70,
        cltv: 70,
        reservesMonths: 9,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toMatch(/foreign national cap 65%/);
  });

  it('fails a primary-residence scenario', () => {
    const result = resultFor(
      'aspire-dscr',
      scenario({ ...dscrBase, occupancy: 'primary' }),
    );
    expect(messages(result)).toContain('primary occupancy is not eligible');
  });

  it('fails Puerto Rico', () => {
    const result = resultFor('aspire-dscr', { ...dscrBase, state: 'PR', city: '' });
    expect(messages(result)).toContain('PR is not an eligible state');
  });
});

describe('FMC 10', () => {
  it('passes a full-doc primary purchase inside the grid', () => {
    const result = resultFor(
      'fmc-10-full-doc',
      scenario({ ltv: 80, cltv: 80, fico: 720, reservesMonths: 3 }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails insufficient reserves on a $1.2M loan', () => {
    const result = resultFor(
      'fmc-10-full-doc',
      scenario({
        loanAmount: 1200000,
        ltv: 70,
        cltv: 70,
        reservesMonths: 3,
      }),
    );
    expect(messages(result)).toContain('Min reserves are 6 months; scenario has 3 months');
  });

  it('fails investment LTV above 75% when FICO is 680', () => {
    const result = resultFor(
      'fmc-10-full-doc',
      scenario({
        occupancy: 'investment',
        fico: 680,
        ltv: 78,
        cltv: 78,
        reservesMonths: 6,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toMatch(/investment LTV above 75% requires min FICO 700/);
  });

  it('fails DSCR below 0.80', () => {
    const result = resultFor(
      'fmc-10-dscr',
      scenario({
        occupancy: 'investment',
        docType: 'dscr',
        dti: null,
        dscr: 0.78,
        fico: 740,
        ltv: 70,
        cltv: 70,
        reservesMonths: 6,
      }),
    );
    expect(messages(result)).toContain('Min DSCR is 0.80; scenario is 0.78');
  });
});

describe('FMC 15 Investor DSCR', () => {
  it('passes a 740 FICO purchase at 80% LTV', () => {
    const result = resultFor(
      'fmc-15-investor-dscr',
      scenario({
        occupancy: 'investment',
        docType: 'dscr',
        dti: null,
        dscr: 1.2,
        fico: 740,
        ltv: 80,
        cltv: 80,
        loanAmount: 900000,
        reservesMonths: 6,
      }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails a short-term rental above the 75% overlay and still cites the matrix', () => {
    const result = resultFor(
      'fmc-15-investor-dscr',
      scenario({
        occupancy: 'investment',
        docType: 'dscr',
        dti: null,
        dscr: 1.2,
        fico: 740,
        ltv: 80,
        cltv: 80,
        loanAmount: 900000,
        reservesMonths: 6,
        shortTermRental: true,
      }),
    );
    expect(result.status).toBe('not_eligible');
    expect(messages(result)).toMatch(/short-term rental max LTV 75%/);
  });
});

describe('FMC 15 closed-end second', () => {
  it('passes a primary CES when CLTV is inside the grid', () => {
    const result = resultFor(
      'fmc-15-ces',
      scenario({
        lienPosition: 2,
        loanAmount: 200000,
        fico: 720,
        ltv: 20,
        cltv: 80,
        dti: 40,
        reservesMonths: 3,
      }),
    );
    expect(result.status).toBe('eligible');
  });

  it('fails a first-lien scenario', () => {
    const result = resultFor('fmc-15-ces', scenario());
    expect(messages(result)).toContain('closed-end second');
  });
});

describe('citations', () => {
  it('includes investor, program, document, and page on every failure', () => {
    const evaluation = evaluateScenario(
      scenario({ fico: 600, ltv: 95, cltv: 95, dti: 60, reservesMonths: 0 }),
      rules,
    );
    for (const result of evaluation.results) {
      expect(result.status).toBe('not_eligible');
      expect(result.failures.length).toBeGreaterThan(0);
      for (const failure of result.failures) {
        expect(failure.citation.investor).toBeTruthy();
        expect(failure.citation.program).toBeTruthy();
        expect(failure.citation.document).toBeTruthy();
        expect(failure.citation.page).toBeTruthy();
        expect(failure.message.length).toBeGreaterThan(10);
      }
    }
  });
});
