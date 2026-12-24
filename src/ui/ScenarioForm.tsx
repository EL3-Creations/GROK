import type { ChangeEvent, ReactNode } from 'react';
import type {
  BorrowerResidency,
  DocType,
  LoanPurpose,
  MortgageLates,
  Occupancy,
  PropertyType,
  Scenario,
} from '../engine/types';
import { US_STATES } from './defaults';

interface Props {
  scenario: Scenario;
  onChange: <K extends keyof Scenario>(key: K, value: Scenario[K]) => void;
  onSubmit: () => void;
}

function numberOrNull(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export function ScenarioForm({ scenario, onChange, onSubmit }: Props) {
  function onNumber(key: keyof Scenario) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      onChange(key, Number(event.target.value) as Scenario[typeof key]);
    };
  }

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="card-head">
        <div>
          <h2>Scenario</h2>
          <p>Fields stay on this machine. Nothing is saved or sent.</p>
        </div>
      </div>

      <Section title="Loan">
        <div className="grid">
          <label>
            Loan purpose
            <select
              value={scenario.loanPurpose}
              onChange={(event) => onChange('loanPurpose', event.target.value as LoanPurpose)}
            >
              <option value="purchase">Purchase</option>
              <option value="rate_term_refi">Rate-term refinance</option>
              <option value="cash_out_refi">Cash-out refinance</option>
            </select>
          </label>
          <label>
            Lien position
            <select
              value={scenario.lienPosition}
              onChange={(event) => onChange('lienPosition', Number(event.target.value) as 1 | 2)}
            >
              <option value={1}>First lien</option>
              <option value={2}>Closed-end second</option>
            </select>
          </label>
          <label>
            Loan amount
            <input type="number" min={1} value={scenario.loanAmount} onChange={onNumber('loanAmount')} />
          </label>
          <label>
            Doc type
            <select
              value={scenario.docType}
              onChange={(event) => onChange('docType', event.target.value as DocType)}
            >
              <option value="full_doc">Full doc</option>
              <option value="bank_statement">Bank statement</option>
              <option value="pnl">P&amp;L</option>
              <option value="asset_depletion">Asset depletion</option>
              <option value="asset_utilization">Asset utilization</option>
              <option value="wvoe">Written VOE</option>
              <option value="form_1099">1099</option>
              <option value="dscr">DSCR</option>
              <option value="dscr_no_ratio">DSCR no-ratio</option>
            </select>
          </label>
          <label>
            LTV %
            <input type="number" step="0.01" value={scenario.ltv} onChange={onNumber('ltv')} />
          </label>
          <label>
            CLTV %
            <input type="number" step="0.01" value={scenario.cltv} onChange={onNumber('cltv')} />
          </label>
          <label>
            DTI %
            <input
              type="number"
              step="0.01"
              value={scenario.dti ?? ''}
              onChange={(event) => onChange('dti', numberOrNull(event.target.value))}
            />
          </label>
          <label>
            DSCR
            <input
              type="number"
              step="0.01"
              value={scenario.dscr ?? ''}
              onChange={(event) => onChange('dscr', numberOrNull(event.target.value))}
            />
          </label>
        </div>
      </Section>

      <Section title="Borrower">
        <div className="grid">
          <label>
            FICO
            <input type="number" min={300} max={850} value={scenario.fico} onChange={onNumber('fico')} />
          </label>
          <label>
            Borrower residency
            <select
              value={scenario.borrowerResidency}
              onChange={(event) =>
                onChange('borrowerResidency', event.target.value as BorrowerResidency)
              }
            >
              <option value="us_citizen">US citizen</option>
              <option value="permanent_resident">Permanent resident</option>
              <option value="non_permanent_resident">Non-permanent resident</option>
              <option value="foreign_national">Foreign national</option>
            </select>
          </label>
          <label>
            Reserves (months)
            <input
              type="number"
              min={0}
              step="1"
              value={scenario.reservesMonths}
              onChange={onNumber('reservesMonths')}
            />
          </label>
        </div>
        <div className="checks section-checks">
          <label>
            <input
              type="checkbox"
              checked={scenario.firstTimeHomebuyer}
              onChange={(event) => onChange('firstTimeHomebuyer', event.target.checked)}
            />
            First-time homebuyer
          </label>
          <label>
            <input
              type="checkbox"
              checked={scenario.firstTimeInvestor}
              onChange={(event) => onChange('firstTimeInvestor', event.target.checked)}
            />
            First-time investor
          </label>
        </div>
      </Section>

      <Section title="Property">
        <div className="grid">
          <label>
            Occupancy
            <select
              value={scenario.occupancy}
              onChange={(event) => onChange('occupancy', event.target.value as Occupancy)}
            >
              <option value="primary">Primary</option>
              <option value="second_home">Second home</option>
              <option value="investment">Investment</option>
            </select>
          </label>
          <label>
            Property type
            <select
              value={scenario.propertyType}
              onChange={(event) => onChange('propertyType', event.target.value as PropertyType)}
            >
              <option value="sfr">SFR</option>
              <option value="pud">PUD</option>
              <option value="condo_warrantable">Warrantable condo</option>
              <option value="condo_nonwarrantable">Non-warrantable condo</option>
              <option value="condotel">Condotel</option>
              <option value="two_unit">2-unit</option>
              <option value="three_four_unit">3-4 unit</option>
              <option value="five_eight_unit">5-8 unit</option>
              <option value="manufactured">Manufactured</option>
              <option value="coop">Co-op</option>
            </select>
          </label>
          <label>
            State
            <select value={scenario.state} onChange={(event) => onChange('state', event.target.value)}>
              {US_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>
          <label>
            City (optional)
            <input
              value={scenario.city ?? ''}
              onChange={(event) => onChange('city', event.target.value)}
              placeholder="Baltimore, Philadelphia…"
            />
          </label>
        </div>
        <div className="checks section-checks">
          <label>
            <input
              type="checkbox"
              checked={scenario.shortTermRental}
              onChange={(event) => onChange('shortTermRental', event.target.checked)}
            />
            Short-term rental
          </label>
        </div>
      </Section>

      <Section title="Credit">
        <div className="grid">
          <label>
            Mortgage lates
            <select
              value={scenario.mortgageLates}
              onChange={(event) => onChange('mortgageLates', event.target.value as MortgageLates)}
            >
              <option value="none">None</option>
              <option value="1x30x12">1x30x12</option>
              <option value="2x30x12">2x30x12</option>
              <option value="1x60x12">1x60x12</option>
              <option value="1x90x12">1x90x12</option>
              <option value="worse">Worse</option>
            </select>
          </label>
          <label>
            Bankruptcy months seasoned
            <input
              type="number"
              min={0}
              value={scenario.bankruptcyMonths ?? ''}
              onChange={(event) => onChange('bankruptcyMonths', numberOrNull(event.target.value))}
              placeholder="Leave blank if none"
            />
          </label>
          <label>
            Foreclosure months seasoned
            <input
              type="number"
              min={0}
              value={scenario.foreclosureMonths ?? ''}
              onChange={(event) => onChange('foreclosureMonths', numberOrNull(event.target.value))}
              placeholder="Leave blank if none"
            />
          </label>
          <label>
            Short sale months seasoned
            <input
              type="number"
              min={0}
              value={scenario.shortSaleMonths ?? ''}
              onChange={(event) => onChange('shortSaleMonths', numberOrNull(event.target.value))}
              placeholder="Leave blank if none"
            />
          </label>
          <label>
            Deed-in-lieu months seasoned
            <input
              type="number"
              min={0}
              value={scenario.deedInLieuMonths ?? ''}
              onChange={(event) => onChange('deedInLieuMonths', numberOrNull(event.target.value))}
              placeholder="Leave blank if none"
            />
          </label>
        </div>
      </Section>

      <div className="form-actions">
        <button type="submit" className="primary">
          Check programs
        </button>
      </div>
    </form>
  );
}
