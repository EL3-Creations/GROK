import type { EvaluationResult, LibraryNote } from '../engine/types';

interface Props {
  evaluation: EvaluationResult | null;
  eligibleCount: number;
  notes: LibraryNote[];
  programCount: number;
}

export function Results({ evaluation, eligibleCount, notes, programCount }: Props) {
  return (
    <section className="card results">
      <div className="card-head">
        <h2>Program results</h2>
        <p>
          {evaluation
            ? `${eligibleCount} of ${programCount} modeled programs are eligible on this sample check.`
            : 'Run a check to see every modeled program.'}
        </p>
      </div>

      <details className="notes">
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
        <p className="empty">No results yet. Fill the scenario and choose Check programs.</p>
      ) : (
        <div className="result-list">
          {evaluation.results.map((result) => (
            <article key={result.programId} className={`result ${result.status}`}>
              <header>
                <div>
                  <p className="investor">{result.investor}</p>
                  <h3>{result.programName}</h3>
                </div>
                <span className={`pill ${result.status}`}>
                  {result.status === 'eligible' ? 'Eligible' : 'Not eligible'}
                </span>
              </header>
              <p className="source">
                {result.source.document} · effective {result.source.effective}
              </p>
              {result.failures.length > 0 ? (
                <ul className="failures">
                  {result.failures.map((failure, index) => (
                    <li key={`${failure.rule}-${index}`}>
                      <strong>{failure.message}</strong>
                      <span className="citation">
                        {failure.citation.investor} · {failure.citation.program} ·{' '}
                        {failure.citation.document} · p.&nbsp;{failure.citation.page}
                      </span>
                    </li>
                  ))}
                </ul>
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
          ))}
        </div>
      )}
    </section>
  );
}
