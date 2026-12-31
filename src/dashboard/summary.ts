import { shortInvestorName, shortProgramLabel } from '../charts/derive';
import {
  DOC_LABELS,
  OCCUPANCY_LABELS,
  PURPOSE_LABELS,
  formatMoney,
} from '../engine/labels';
import type {
  EvaluationResult,
  ProgramCategory,
  ProgramRules,
  RulesFile,
  Scenario,
} from '../engine/types';

export interface LibrarySummary {
  programCount: number;
  investorCount: number;
  investors: string[];
  incomeCount: number;
  dscrCount: number;
  secondCount: number;
  warningNotes: number;
}

export interface EligibleProgramRow {
  programId: string;
  label: string;
  investor: string;
}

export interface DashboardSnapshot {
  eligibleCount: number;
  ineligibleCount: number;
  eligiblePrograms: EligibleProgramRow[];
}

const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  income: 'Income',
  dscr: 'DSCR',
  closed_end_second: 'Closed-end second',
};

export function categoryLabel(category: ProgramCategory): string {
  return CATEGORY_LABELS[category];
}

export function librarySummary(rules: RulesFile): LibrarySummary {
  const investors = [...new Set(rules.programs.map((program) => shortInvestorName(program.investor)))];
  return {
    programCount: rules.programs.length,
    investorCount: investors.length,
    investors,
    incomeCount: rules.programs.filter((program) => program.category === 'income').length,
    dscrCount: rules.programs.filter((program) => program.category === 'dscr').length,
    secondCount: rules.programs.filter((program) => program.category === 'closed_end_second').length,
    warningNotes: rules.notes.filter((note) => note.severity === 'warning').length,
  };
}

export function scenarioHeadline(scenario: Scenario): string {
  const place = scenario.city ? `${scenario.city}, ${scenario.state}` : scenario.state;
  const ratio = scenario.docType === 'dscr' || scenario.docType === 'dscr_no_ratio'
    ? scenario.dscr != null
      ? `DSCR ${scenario.dscr.toFixed(2)}`
      : 'DSCR —'
    : scenario.dti != null
      ? `DTI ${scenario.dti}%`
      : 'DTI —';
  return [
    PURPOSE_LABELS[scenario.loanPurpose],
    OCCUPANCY_LABELS[scenario.occupancy],
    DOC_LABELS[scenario.docType],
    `FICO ${scenario.fico}`,
    `${scenario.ltv}% LTV`,
    formatMoney(scenario.loanAmount),
    place,
    ratio,
  ].join(' · ');
}

export function dashboardSnapshot(
  evaluation: EvaluationResult,
  programs: ProgramRules[],
): DashboardSnapshot {
  const eligiblePrograms = evaluation.results
    .filter((result) => result.status === 'eligible')
    .map((result) => {
      const program = programs.find((item) => item.id === result.programId);
      return {
        programId: result.programId,
        label: program ? shortProgramLabel(program) : result.programName,
        investor: shortInvestorName(result.investor),
      };
    });
  return {
    eligibleCount: eligiblePrograms.length,
    ineligibleCount: evaluation.results.length - eligiblePrograms.length,
    eligiblePrograms,
  };
}

export function topFailureBucket(
  counts: { bucket: string; count: number }[],
): { bucket: string; count: number } | null {
  const ranked = [...counts].filter((item) => item.count > 0).sort((a, b) => b.count - a.count);
  return ranked[0] ?? null;
}
