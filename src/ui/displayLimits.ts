import { rowMatchesPropertyGroup } from '../engine/labels';
import type { ProgramRules, Scenario } from '../engine/types';

export function formatMoney(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function programKeyLimits(program: ProgramRules): string[] {
  const limits = [`Min FICO ${program.minFico}`, `Max loan ${formatMoney(program.maxLoanAmount)}`];
  if (program.dti) limits.push(`Max DTI ${program.dti.maxDti}%`);
  if (program.dscr && !program.dscr.noRatio) limits.push(`Min DSCR ${program.dscr.minDscr.toFixed(2)}`);
  return limits;
}

export function matchingGridMaxLtv(program: ProgramRules, scenario: Scenario): number | null {
  const rows = program.ltvGrid.rows.filter((row) => {
    if (scenario.fico < row.minFico) return false;
    if (scenario.loanAmount > row.maxLoanAmount) return false;
    if (row.minLoanAmount != null && scenario.loanAmount < row.minLoanAmount) return false;
    if (!rowMatchesPropertyGroup(row.propertyGroup, scenario.propertyType)) return false;
    if (row.docTypes && !row.docTypes.includes(scenario.docType)) return false;
    if (row.minDscr != null && (scenario.dscr == null || scenario.dscr < row.minDscr)) return false;
    if (row.maxDscr != null && (scenario.dscr == null || scenario.dscr > row.maxDscr)) return false;
    return true;
  });
  if (rows.length === 0) return null;
  const row = [...rows].sort((a, b) => {
    const dscrDelta = (b.minDscr ?? -1) - (a.minDscr ?? -1);
    if (dscrDelta !== 0) return dscrDelta;
    if (b.minFico !== a.minFico) return b.minFico - a.minFico;
    return a.maxLoanAmount - b.maxLoanAmount;
  })[0];
  const cell = row.maxLtv[scenario.occupancy]?.[scenario.loanPurpose];
  return cell ?? null;
}

export function bestAvailableMaxLtv(
  programs: ProgramRules[],
  eligibleIds: string[],
  scenario: Scenario,
): number | null {
  const values = programs
    .filter((program) => eligibleIds.includes(program.id))
    .map((program) => matchingGridMaxLtv(program, scenario))
    .filter((value): value is number => value != null);
  if (values.length === 0) return null;
  return Math.max(...values);
}
