import { describe, expect, it } from 'vitest';
import { evaluateScenario } from '../engine/evaluate';
import { loadSampleRules } from '../engine/loadSampleRules';
import { failureReasonCounts } from '../charts/derive';
import { DEFAULT_SCENARIO, PRESETS } from '../ui/defaults';
import {
  dashboardSnapshot,
  librarySummary,
  scenarioHeadline,
  topFailureBucket,
} from './summary';

const rules = loadSampleRules();

describe('librarySummary', () => {
  it('counts the sample library from the rules file', () => {
    const summary = librarySummary(rules);
    expect(summary.programCount).toBe(rules.programs.length);
    expect(summary.programCount).toBe(13);
    expect(summary.investors).toEqual(['Aspire', 'FMC', 'MCAN']);
    expect(summary.investorCount).toBe(3);
    expect(summary.incomeCount + summary.dscrCount + summary.secondCount).toBe(13);
    expect(summary.warningNotes).toBe(rules.notes.filter((note) => note.severity === 'warning').length);
  });
});

describe('scenarioHeadline', () => {
  it('describes the default sample scenario from its fields', () => {
    expect(scenarioHeadline(DEFAULT_SCENARIO)).toContain('purchase');
    expect(scenarioHeadline(DEFAULT_SCENARIO)).toContain('primary');
    expect(scenarioHeadline(DEFAULT_SCENARIO)).toContain('FICO 740');
    expect(scenarioHeadline(DEFAULT_SCENARIO)).toContain('75% LTV');
    expect(scenarioHeadline(DEFAULT_SCENARIO)).toContain('Austin, TX');
  });
});

describe('dashboardSnapshot', () => {
  it('lists only programs the engine marked eligible', () => {
    const evaluation = evaluateScenario(DEFAULT_SCENARIO, rules);
    const snapshot = dashboardSnapshot(evaluation, rules.programs);
    const eligibleIds = evaluation.results
      .filter((result) => result.status === 'eligible')
      .map((result) => result.programId);
    expect(snapshot.eligiblePrograms.map((row) => row.programId)).toEqual(eligibleIds);
    expect(snapshot.eligibleCount).toBe(eligibleIds.length);
    expect(snapshot.ineligibleCount).toBe(evaluation.results.length - eligibleIds.length);
    expect(snapshot.eligiblePrograms.every((row) => row.label.length > 0)).toBe(true);
  });

  it('changes with a cash-out preset instead of using fixed counts', () => {
    const cashOut = PRESETS.find((preset) => preset.id === 'cashout-fail');
    expect(cashOut).toBeTruthy();
    const primary = dashboardSnapshot(evaluateScenario(DEFAULT_SCENARIO, rules), rules.programs);
    const failed = dashboardSnapshot(evaluateScenario(cashOut!.scenario, rules), rules.programs);
    expect(failed.eligibleCount).toBeLessThan(primary.eligibleCount);
  });
});

describe('topFailureBucket', () => {
  it('returns the most common failed rule group from an evaluation', () => {
    const cashOut = PRESETS.find((preset) => preset.id === 'cashout-fail')!;
    const evaluation = evaluateScenario(cashOut.scenario, rules);
    const top = topFailureBucket(failureReasonCounts(evaluation));
    expect(top).not.toBeNull();
    expect(top!.count).toBeGreaterThan(0);
    const counts = failureReasonCounts(evaluation);
    expect(top!.count).toBe(Math.max(...counts.map((item) => item.count)));
  });

  it('returns null when no rules failed', () => {
    expect(topFailureBucket([{ bucket: 'LTV', count: 0 }])).toBeNull();
  });
});
