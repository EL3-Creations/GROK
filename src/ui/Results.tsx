import { useMemo, useState } from 'react';
import type { EvaluationResult, LibraryNote, ProgramRules } from '../engine/types';
import { shortProgramLabel } from '../charts/derive';
import { programKeyLimits } from './displayLimits';

interface Props {
  evaluation: EvaluationResult | null;
  notes: LibraryNote[];
  programs: ProgramRules[];
}

export function Results({ evaluation, notes, programs }: Props) {
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const visible = useMemo(() => {
    if (!evaluation) return [];
    return eligibleOnly
      ? evaluation.results.filter((result) => result.status === 'eligible')
      : evaluation.results;
  }, [eligibleOnly, evaluation]);

  return (
    <section className="results">
      <div className="toolbar">
        <div>
          <h2>Program results</h2>
          <p className="hint">
            {evaluation
              ? 'Sample check only. Confirm any live file against the current matrix.'
              : 'Run a check to see every modeled program.'}
          </p>
        </div>
        {evaluation ? (
          <button
            type="button"
            className={`chip ${eligibleOnly ? 'active' : ''}`}
            aria-pressed={eligibleOnly}
            onClick={() => setEligibleOnly((value) => !value)}
          >
            {eligibleOnly ? 'Showing eligible only' : 'Filter to eligible only'}
          </button>
        ) : null}
      </div>

      <details className="notes card">
        <summary>Library notes and known conflicts</summary>
        <ul>
          {notes.map((note) => (
            <li key={note.id} className={note.severity}>
              {note.text}
            </li>
          ))}
        </ul>
      </details>

      {!evaluation ? (
        <div className="card">
          <p className="empty">No results yet. Fill the scenario and choose Check programs.</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="card">
          <p className="empty">No eligible programs for this sample check.</p>
        </div>
      ) : (
        <div className="result-list">
          {visible.map((result) => {
            const program = programs.find((item) => item.id === result.programId);
            return (
              <article
                key={result.programId}
                id={`program-${result.programId}`}
                className={`card result ${result.status}`}
              >
                <header>
                  <div>
                    <p className="investor">{result.investor}</p>
                    <h3>
                      {program
                        ? shortProgramLabel(program)
                        : result.programName}
                    </h3>
                  </div>
                  <span className={`pill ${result.status}`}>
                    {result.status === 'eligible' ? 'Eligible' : 'Not eligible'}
                  </span>
                </header>
                <p className="source">
                  {result.source.document} · effective {result.source.effective}
                </p>
                {program ? (
                  <div className="limit-row">
                    {programKeyLimits(program).map((limit) => (
                      <span key={limit}>{limit}</span>
                    ))}
                  </div>
                ) : null}
                {result.failures.length > 0 ? (
                  <details className="fail-list" open>
                    <summary>
                      {result.failures.length} failed rule{result.failures.length === 1 ? '' : 's'}
                    </summary>
                    <ul>
                      {result.failures.map((failure, index) => (
                        <li key={`${failure.rule}-${index}`}>
                          {failure.message}
                          <span className="citation">
                            {failure.citation.investor} · {failure.citation.program} ·{' '}
                            {failure.citation.document} · p.&nbsp;{failure.citation.page}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <p className="pass">All modeled rules for this program passed.</p>
                )}
                {result.warnings.length > 0 ? (
                  <ul className="warnings">
                    {result.warnings.map((warning, index) => (
                      <li key={`${warning.rule}-${index}`}>
                        {warning.message}
                        {warning.citation ? (
                          <span className="citation">
                            {warning.citation.investor} · {warning.citation.program} ·{' '}
                            {warning.citation.document} · p.&nbsp;{warning.citation.page}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
