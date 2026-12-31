import type { EvaluationResult, RulesFile, Scenario } from '../engine/types';
import {
  dashboardSnapshot,
  librarySummary,
  scenarioHeadline,
  topFailureBucket,
} from '../dashboard/summary';
import {
  eligibilityDonut,
  failureReasonCounts,
  ficoLtvSeries,
  programLtvBars,
} from '../charts/derive';
import { bestAvailableMaxLtv } from './displayLimits';
import {
  EligibilityDonut,
  FailureReasonChart,
  FicoLtvChart,
  ProgramLtvChart,
} from './Charts';
import { PRESETS } from './defaults';

interface Props {
  rules: RulesFile;
  scenario: Scenario;
  evaluation: EvaluationResult;
  onPreset: (scenario: Scenario) => void;
  onOpenScenario: (programId?: string) => void;
  onOpenCalculators: () => void;
  onOpenPrograms: () => void;
}

export function Dashboard({
  rules,
  scenario,
  evaluation,
  onPreset,
  onOpenScenario,
  onOpenCalculators,
  onOpenPrograms,
}: Props) {
  const library = librarySummary(rules);
  const snapshot = dashboardSnapshot(evaluation, rules.programs);
  const failures = failureReasonCounts(evaluation);
  const topFailure = topFailureBucket(failures);
  const bestLtv = bestAvailableMaxLtv(
    rules.programs,
    snapshot.eligiblePrograms.map((row) => row.programId),
    scenario,
  );
  const chartData = {
    donut: eligibilityDonut(evaluation),
    ltvBars: programLtvBars(rules.programs, scenario),
    failures,
    ficoSeries: ficoLtvSeries(scenario, rules),
  };

  return (
    <>
      <section className="card dash-hero">
        <div>
          <p className="eyebrow">Current sample scenario</p>
          <h2>Program fit</h2>
          <p className="hint">{scenarioHeadline(scenario)}</p>
        </div>
        <div className="dash-actions">
          <button type="button" className="primary" onClick={() => onOpenScenario()}>
            Edit scenario
          </button>
          <button type="button" className="chip" onClick={onOpenCalculators}>
            Calculators
          </button>
          <button type="button" className="chip" onClick={onOpenPrograms}>
            Program library
          </button>
        </div>
      </section>

      <section className="presets" aria-label="Sample scenarios">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="chip"
            onClick={() => onPreset(preset.scenario)}
          >
            {preset.label}
          </button>
        ))}
      </section>

      <section className="stat-grid" aria-label="Dashboard summary">
        <article className="card stat-card">
          <p>Programs in library</p>
          <strong>{library.programCount}</strong>
          <span>
            {library.investorCount} investors in the sample library
          </span>
        </article>
        <article className="card stat-card">
          <p>Eligible now</p>
          <strong>{snapshot.eligibleCount}</strong>
          <span className="delta pass">{snapshot.eligibleCount} programs passed</span>
        </article>
        <article className="card stat-card">
          <p>Not eligible</p>
          <strong>{snapshot.ineligibleCount}</strong>
          <span className="delta fail">{snapshot.ineligibleCount} programs failed</span>
        </article>
        <article className="card stat-card">
          <p>Best max LTV available</p>
          <strong>{bestLtv != null ? `${bestLtv}%` : '—'}</strong>
          <span>
            {topFailure
              ? `Most common miss: ${topFailure.bucket} (${topFailure.count})`
              : 'No failed rules on this scenario'}
          </span>
        </article>
      </section>

      <section className="chart-grid" aria-label="Dashboard charts">
        <EligibilityDonut slices={chartData.donut} empty={false} />
        <ProgramLtvChart
          bars={chartData.ltvBars}
          empty={false}
          onSelect={(programId) => onOpenScenario(programId)}
        />
        <FailureReasonChart counts={chartData.failures} empty={false} />
        <FicoLtvChart points={chartData.ficoSeries} scenarioFico={scenario.fico} empty={false} />
      </section>

      <section className="dash-split">
        <article className="card">
          <div className="card-head">
            <div>
              <h2>Programs that fit</h2>
              <p>Eligible sample programs for the current scenario.</p>
            </div>
          </div>
          {snapshot.eligiblePrograms.length === 0 ? (
            <p className="empty">No modeled program fits this scenario.</p>
          ) : (
            <ul className="fit-list">
              {snapshot.eligiblePrograms.map((row) => (
                <li key={row.programId} id={`program-${row.programId}`}>
                  <strong>{row.label}</strong>
                  <span className="pill eligible">Eligible</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="card">
          <div className="card-head">
            <div>
              <h2>Library notes</h2>
              <p>{library.warningNotes} warnings in the sample library.</p>
            </div>
          </div>
          <ul className="note-list">
            {rules.notes.map((note) => (
              <li key={note.id} className={note.severity === 'warning' ? 'warning' : ''}>
                {note.text}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </>
  );
}
