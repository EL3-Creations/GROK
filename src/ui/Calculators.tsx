import { useMemo, useState } from 'react';
import { calculateDti } from '../engine/calculators';
import {
  dscrCompare,
  ltvStack,
  paymentBreakdown,
  paymentTotal,
} from '../charts/derive';
import { DscrCompareChart, LtvStackChart, PaymentDonut } from './Charts';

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
  const [principalAndInterest, setPrincipalAndInterest] = useState(2100);
  const [taxes, setTaxes] = useState(400);
  const [insurance, setInsurance] = useState(150);
  const [hoa, setHoa] = useState(50);
  const [debts, setDebts] = useState(800);
  const [rent, setRent] = useState(3600);

  const stack = ltvStack(propertyValue, firstLien, otherLiens);
  const payments = paymentBreakdown({ principalAndInterest, taxes, insurance, hoa });
  const pitia = paymentTotal(payments);
  const dscr = dscrCompare(rent, pitia);
  const dti = useMemo(() => {
    if (income <= 0) return 0;
    return calculateDti({
      grossMonthlyIncome: income,
      proposedHousingPayment: pitia,
      otherMonthlyDebts: Math.max(0, debts),
    });
  }, [debts, income, pitia]);

  return (
    <div className="calc-stack">
      <div className="calc-page">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>LTV / CLTV</h2>
              <p>Loan amount divided by property value, plus other liens for CLTV.</p>
            </div>
          </div>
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
            LTV {stack.ltv}% · CLTV {stack.cltv}%
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => onApplyLtv(stack.ltv, stack.cltv, firstLien)}
          >
            Use in scenario
          </button>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Payment and DTI</h2>
              <p>PITIA is the sum of principal and interest, taxes, insurance, and HOA.</p>
            </div>
          </div>
          <label>
            Gross monthly income
            <input type="number" value={income} onChange={(e) => setIncome(Number(e.target.value))} />
          </label>
          <label>
            Principal & interest
            <input
              type="number"
              value={principalAndInterest}
              onChange={(e) => setPrincipalAndInterest(Number(e.target.value))}
            />
          </label>
          <label>
            Taxes
            <input type="number" value={taxes} onChange={(e) => setTaxes(Number(e.target.value))} />
          </label>
          <label>
            Insurance
            <input type="number" value={insurance} onChange={(e) => setInsurance(Number(e.target.value))} />
          </label>
          <label>
            HOA
            <input type="number" value={hoa} onChange={(e) => setHoa(Number(e.target.value))} />
          </label>
          <label>
            Other monthly debts
            <input type="number" value={debts} onChange={(e) => setDebts(Number(e.target.value))} />
          </label>
          <p className="calc-out">
            PITIA {pitia.toLocaleString('en-US')} · DTI {dti}%
          </p>
          <button type="button" className="primary" onClick={() => onApplyDti(dti)}>
            Use in scenario
          </button>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>DSCR</h2>
              <p>Gross monthly rent divided by the payment breakdown total.</p>
            </div>
          </div>
          <label>
            Gross monthly rent
            <input type="number" value={rent} onChange={(e) => setRent(Number(e.target.value))} />
          </label>
          <p className="calc-out">DSCR {dscr.ratio}</p>
          <button type="button" className="primary" onClick={() => onApplyDscr(dscr.ratio)}>
            Use in scenario
          </button>
        </section>
      </div>

      <div className="chart-grid">
        <LtvStackChart stack={stack} />
        <PaymentDonut slices={payments} />
        <DscrCompareChart data={dscr} />
      </div>
    </div>
  );
}
