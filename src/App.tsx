import { useMemo, useState } from 'react';
import { evaluateScenario } from './engine/evaluate';
import { loadSampleRules } from './engine/loadSampleRules';
import type { EvaluationResult, Scenario } from './engine/types';
import { Calculators } from './ui/Calculators';
import { DEFAULT_SCENARIO, PRESETS } from './ui/defaults';
import { Results } from './ui/Results';
import { ScenarioForm } from './ui/ScenarioForm';

const rules = loadSampleRules();

export default function App() {
  const [scenario, setScenario] = useState<Scenario>(DEFAULT_SCENARIO);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const eligibleCount = useMemo(
    () => evaluation?.results.filter((item) => item.status === 'eligible').length ?? 0,
    [evaluation],
  );

  function update<K extends keyof Scenario>(key: K, value: Scenario[K]) {
    setScenario((current) => ({ ...current, [key]: value }));
  }

  function runCheck(next: Scenario = scenario) {
    setEvaluation(evaluateScenario(next, rules));
  }

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">Broker desk tool</p>
        <h1>Borrower scenario checker</h1>
        <p className="lede">
          Enter a non-QM or investor scenario and see every modeled program as eligible or
          not eligible, with the failed rule, the numbers, and the source citation.
        </p>
      </header>

      <div className="banner" role="status">
        <strong>SAMPLE DATA — not for real loan decisions.</strong> Values are a representative
        subset extracted for software testing. Confirm every rule against the current investor
        matrix before any live file.
      </div>

      <section className="presets" aria-label="Sample scenarios">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="ghost"
            onClick={() => {
              setScenario(preset.scenario);
              runCheck(preset.scenario);
            }}
          >
            {preset.label}
          </button>
        ))}
      </section>

      <div className="layout">
        <div className="stack">
          <ScenarioForm scenario={scenario} onChange={update} onSubmit={() => runCheck()} />
          <Calculators
            onApplyLtv={(ltv, cltv, loanAmount) => {
              setScenario((current) => ({ ...current, ltv, cltv, loanAmount }));
            }}
            onApplyDti={(dti) => update('dti', dti)}
            onApplyDscr={(dscr) => update('dscr', dscr)}
          />
        </div>
        <Results
          evaluation={evaluation}
          eligibleCount={eligibleCount}
          notes={rules.notes}
          programCount={rules.programs.length}
        />
      </div>
    </div>
  );
}
