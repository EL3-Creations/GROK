import { describe, expect, it } from 'vitest';
import { parseRulesFile } from './loadRules';
import { loadSampleRules } from './loadSampleRules';

describe('parseRulesFile', () => {
  it('loads the sample file', () => {
    const rules = loadSampleRules();
    expect(rules.programs.length).toBe(13);
  });

  it('rejects a file that is not marked sample', () => {
    expect(() =>
      parseRulesFile({
        meta: {
          sample: false,
          disclaimer: 'x',
          schemaVersion: '1',
          generated: '2026-12-24',
          title: 'x',
        },
        notes: [],
        programs: [],
      }),
    ).toThrow(/meta.sample/);
  });
});
