import { useState } from 'react';
import { calculateDscr, calculateDti, calculateLtvCltv } from '../engine/calculators';

interface Props {
  onApplyLtv: (ltv: number, cltv: number, loanAmount: number) => void;
  onApplyDti: (dti: number) => void;
  onApplyDscr: (dscr: number) => void;
}

export function Calculators({ onApplyLtv, onApplyDti, onApplyDscr }: Props) {
  const [propertyValue, setPropertyValue] = useState(600000);
  const [firstLien, setFirstLien] = useState(450000);
  const [otherLiens, setOtherLiens] = useState(0);
  const [income, setIncome] = useState(12000);
  const [housing, setHousing] = useState(3200);
  const [debts, setDebts] = useState(800);
  const [rent, setRent] = useState(3600);
  const [pitia, setPitia] = useState(2800);
  const ltvResult =
    propertyValue > 0 && firstLien > 0
      ? calculateLtvCltv({
          propertyValue,
          firstLienAmount: firstLien,
          otherLienAmount: Math.max(0, otherLiens),
        })
      : { ltv: 0, cltv: 0 };
  const dti =
    income > 0
      ? calculateDti({
          grossMonthlyIncome: income,
          proposedHousingPayment: Math.max(0, housing),
          otherMonthlyDebts: Math.max(0, debts),
        })
      : 0;
  const dscr = pitia > 0 ? calculateDscr({ grossMonthlyRent: Math.max(0, rent), pitia }) : 0;

  return (
    <section className="card">
      <div className="card-head">
        <h2>Calculators</h2>
        <p>Compute LTV/CLTV, DTI, or DSCR and send the result to the scenario form.</p>
      </div>
      <div className="calc-grid">
        <div>
          <h3>LTV / CLTV</h3>
          <label>
            Property value
            <input type="number" value={propertyValue} onChange={(e) => setPropertyValue(Number(e.target.value))} />
          </label>
          <label>
            Subject loan / first lien
            <input type="number" value={firstLien} onChange={(e) => setFirstLien(Number(e.target.value))} />
          </label>
          <label>
            Other liens
            <input type="number" value={otherLiens} onChange={(e) => setOtherLiens(Number(e.target.value))} />
          </label>
          <p className="calc-out">
            LTV {ltvResult.ltv}% · CLTV {ltvResult.cltv}%
          </p>
          <button type="button" className="ghost" onClick={() => onApplyLtv(ltvResult.ltv, ltvResult.cltv, firstLien)}>
            Use in scenario
          </button>
        </div>
        <div>
          <h3>DTI</h3>
          <label>
            Gross monthly income
            <input type="number" value={income} onChange={(e) => setIncome(Number(e.target.value))} />
          </label>
          <label>
            Proposed housing payment
            <input type="number" value={housing} onChange={(e) => setHousing(Number(e.target.value))} />
          </label>
          <label>
            Other monthly debts
            <input type="number" value={debts} onChange={(e) => setDebts(Number(e.target.value))} />
          </label>
          <p className="calc-out">DTI {dti}%</p>
          <button type="button" className="ghost" onClick={() => onApplyDti(dti)}>
            Use in scenario
          </button>
        </div>
        <div>
          <h3>DSCR</h3>
          <label>
            Gross monthly rent
            <input type="number" value={rent} onChange={(e) => setRent(Number(e.target.value))} />
          </label>
          <label>
            PITIA
            <input type="number" value={pitia} onChange={(e) => setPitia(Number(e.target.value))} />
          </label>
          <p className="calc-out">DSCR {dscr}</p>
          <button type="button" className="ghost" onClick={() => onApplyDscr(dscr)}>
            Use in scenario
          </button>
        </div>
      </div>
    </section>
  );
}
