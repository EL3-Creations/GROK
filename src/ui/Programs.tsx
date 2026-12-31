import { shortInvestorName, shortProgramLabel } from '../charts/derive';
import { formatMoney } from '../engine/labels';
import type { ProgramRules } from '../engine/types';
import { categoryLabel } from '../dashboard/summary';

interface Props {
  programs: ProgramRules[];
}

export function Programs({ programs }: Props) {
  return (
    <section className="program-grid" aria-label="Sample program library">
      {programs.map((program) => (
        <article className="card" key={program.id}>
          <div className="card-head">
            <div>
              <p className="investor">{shortInvestorName(program.investor)}</p>
              <h2>{shortProgramLabel(program)}</h2>
            </div>
            <span className="pill">{categoryLabel(program.category)}</span>
          </div>
          <div className="limit-row">
            <span>Min FICO {program.minFico}</span>
            <span>
              {formatMoney(program.minLoanAmount)}–{formatMoney(program.maxLoanAmount)}
            </span>
            <span>{program.lienPosition === 2 ? '2nd lien' : '1st lien'}</span>
          </div>
          <p className="source">
            {program.source.document}
            {program.source.effective ? ` · ${program.source.effective}` : ''}
          </p>
        </article>
      ))}
    </section>
  );
}
