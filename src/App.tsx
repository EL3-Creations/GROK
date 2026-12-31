import { useEffect, useMemo, useState } from 'react';
import { evaluateScenario } from './engine/evaluate';
import { loadSampleRules } from './engine/loadSampleRules';
import type { EvaluationResult, Scenario } from './engine/types';
import {
  eligibilityDonut,
  failureReasonCounts,
  ficoLtvSeries,
  programLtvBars,
} from './charts/derive';
import { Calculators } from './ui/Calculators';
import {
  EligibilityDonut,
  FailureReasonChart,
  FicoLtvChart,
  ProgramLtvChart,
} from './ui/Charts';
import { Dashboard } from './ui/Dashboard';
import { DEFAULT_SCENARIO, PRESETS } from './ui/defaults';
import { bestAvailableMaxLtv } from './ui/displayLimits';
import { Programs } from './ui/Programs';
import { Results } from './ui/Results';
import { ScenarioForm } from './ui/ScenarioForm';
import {
  applyTheme,
  readStoredTheme,
  storeTheme,
  type ThemePreference,
} from './ui/theme';

const rules = loadSampleRules();

type PageId = 'dashboard' | 'scenario' | 'calculators' | 'programs';

const NAV: { id: PageId | 'settings'; label: string; enabled: boolean }[] = [
  { id: 'dashboard', label: 'Dashboard', enabled: true },
  { id: 'scenario', label: 'Scenario', enabled: true },
  { id: 'calculators', label: 'Calculators', enabled: true },
  { id: 'programs', label: 'Programs', enabled: true },
  { id: 'settings', label: 'Settings', enabled: false },
];

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  scenario: 'Scenario',
  calculators: 'Calculators',
  programs: 'Programs',
};

export default function App() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [scenario, setScenario] = useState<Scenario>(DEFAULT_SCENARIO);
  const [evaluation, setEvaluation] = useState<EvaluationResult>(() =>
    evaluateScenario(DEFAULT_SCENARIO, rules),
  );
  const [themePreference, setThemePreference] = useState<ThemePreference>('dark');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('dark');

  const eligibleCount = useMemo(
    () => evaluation.results.filter((item) => item.status === 'eligible').length,
    [evaluation],
  );
  const chartData = useMemo(
    () => ({
      donut: eligibilityDonut(evaluation),
      ltvBars: programLtvBars(rules.programs, scenario),
      failures: failureReasonCounts(evaluation),
      ficoSeries: ficoLtvSeries(scenario, rules),
    }),
    [evaluation, scenario],
  );

  const bestLtv = useMemo(() => {
    const eligibleIds = evaluation.results
      .filter((item) => item.status === 'eligible')
      .map((item) => item.programId);
    return bestAvailableMaxLtv(rules.programs, eligibleIds, scenario);
  }, [evaluation, scenario]);

  useEffect(() => {
    const preference = readStoredTheme();
    setThemePreference(preference);
    setResolvedTheme(applyTheme(preference));

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const current = readStoredTheme();
      if (current === 'system') {
        setThemePreference('system');
        setResolvedTheme(applyTheme('system'));
      }
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  function update<K extends keyof Scenario>(key: K, value: Scenario[K]) {
    setScenario((current) => ({ ...current, [key]: value }));
  }

  function runCheck(next: Scenario = scenario) {
    setScenario(next);
    setEvaluation(evaluateScenario(next, rules));
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  function toggleTheme() {
    const next: ThemePreference = resolvedTheme === 'dark' ? 'light' : 'dark';
    storeTheme(next);
    setThemePreference(next);
    setResolvedTheme(applyTheme(next));
  }

  const pageTitle = PAGE_TITLES[page];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-mark" aria-hidden="true">
            6S
          </span>
          <span>Sixth Sense</span>
        </div>
        <p className="nav-label">Workspace</p>
        <nav aria-label="Main">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              disabled={!item.enabled}
              onClick={() => {
                if (item.id !== 'settings') setPage(item.id);
              }}
            >
              <span>{item.label}</span>
              {!item.enabled ? <span className="soon">Soon</span> : null}
            </button>
          ))}
        </nav>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="crumb">Sixth Sense · {pageTitle}</p>
            <h1>{pageTitle}</h1>
          </div>
          <div className="topbar-actions">
            <span className="sample-pill">SAMPLE DATA</span>
            <button
              type="button"
              className="theme-switch"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={
                themePreference === 'system' ? 'Using system theme' : `Using ${resolvedTheme} theme`
              }
            >
              <span className={resolvedTheme === 'light' ? 'on' : ''}>☀</span>
              <span className={resolvedTheme === 'dark' ? 'on' : ''}>☾</span>
            </button>
          </div>
        </header>

        {page === 'dashboard' ? (
          <Dashboard
            rules={rules}
            scenario={scenario}
            evaluation={evaluation}
            onPreset={(next) => runCheck(next)}
            onOpenScenario={(programId) => {
              setPage('scenario');
              if (!programId) return;
              window.setTimeout(() => {
                document.getElementById(`program-${programId}`)?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                });
              }, 50);
            }}
            onOpenCalculators={() => setPage('calculators')}
            onOpenPrograms={() => setPage('programs')}
          />
        ) : null}

        {page === 'calculators' ? (
          <Calculators
            onApplyLtv={(ltv, cltv, loanAmount) => {
              setScenario((current) => ({ ...current, ltv, cltv, loanAmount }));
              setPage('scenario');
            }}
            onApplyDti={(dti) => {
              update('dti', dti);
              setPage('scenario');
            }}
            onApplyDscr={(dscr) => {
              update('dscr', dscr);
              setPage('scenario');
            }}
          />
        ) : null}

        {page === 'programs' ? <Programs programs={rules.programs} /> : null}

        {page === 'scenario' ? (
          <>
            <section className="stat-grid" aria-label="Scenario summary">
              <article className="card stat-card">
                <p>Programs checked</p>
                <strong>{rules.programs.length}</strong>
                <span>Sample programs in this run</span>
              </article>
              <article className="card stat-card">
                <p>Eligible</p>
                <strong>{eligibleCount}</strong>
                <span className="delta pass">{eligibleCount} programs passed</span>
              </article>
              <article className="card stat-card">
                <p>Not eligible</p>
                <strong>{rules.programs.length - eligibleCount}</strong>
                <span className="delta fail">
                  {rules.programs.length - eligibleCount} programs failed
                </span>
              </article>
              <article className="card stat-card">
                <p>Best max LTV available</p>
                <strong>{bestLtv != null ? `${bestLtv}%` : '—'}</strong>
                <span>Highest grid LTV among eligible programs</span>
              </article>
            </section>

            <section className="chart-grid" aria-label="Scenario charts">
              <EligibilityDonut slices={chartData.donut} empty={false} />
              <ProgramLtvChart
                bars={chartData.ltvBars}
                empty={false}
                onSelect={(programId) => {
                  document.getElementById(`program-${programId}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }}
              />
              <FailureReasonChart counts={chartData.failures} empty={false} />
              <FicoLtvChart
                points={chartData.ficoSeries}
                scenarioFico={scenario.fico}
                empty={false}
              />
            </section>

            <section className="presets" aria-label="Sample scenarios">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="chip"
                  onClick={() => runCheck(preset.scenario)}
                >
                  {preset.label}
                </button>
              ))}
            </section>

            <div className="layout">
              <ScenarioForm scenario={scenario} onChange={update} onSubmit={() => runCheck()} />
              <Results evaluation={evaluation} notes={rules.notes} programs={rules.programs} />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
