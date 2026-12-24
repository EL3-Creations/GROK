import rawRules from '../../data/sample-program-rules.json';
import { parseRulesFile } from './loadRules';
import type { RulesFile } from './types';

export function loadSampleRules(): RulesFile {
  return parseRulesFile(rawRules);
}
