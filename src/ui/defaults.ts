import type { Scenario } from '../engine/types';

export const DEFAULT_SCENARIO: Scenario = {
  loanPurpose: 'purchase',
  occupancy: 'primary',
  propertyType: 'sfr',
  state: 'TX',
  city: 'Austin',
  loanAmount: 450000,
  fico: 740,
  ltv: 75,
  cltv: 75,
  dti: 38,
  dscr: null,
  docType: 'full_doc',
  reservesMonths: 6,
  bankruptcyMonths: null,
  foreclosureMonths: null,
  shortSaleMonths: null,
  deedInLieuMonths: null,
  mortgageLates: 'none',
  firstTimeHomebuyer: false,
  firstTimeInvestor: false,
  shortTermRental: false,
  lienPosition: 1,
  borrowerResidency: 'us_citizen',
};

export const PRESETS: { id: string; label: string; scenario: Scenario }[] = [
  {
    id: 'primary-purchase',
    label: 'Primary purchase, full doc',
    scenario: DEFAULT_SCENARIO,
  },
  {
    id: 'dscr-investment',
    label: 'DSCR investment purchase',
    scenario: {
      ...DEFAULT_SCENARIO,
      occupancy: 'investment',
      docType: 'dscr',
      dti: null,
      dscr: 1.2,
      ltv: 75,
      cltv: 75,
      loanAmount: 600000,
      reservesMonths: 6,
    },
  },
  {
    id: 'cashout-fail',
    label: 'Cash-out investment, 680 / 75% LTV',
    scenario: {
      ...DEFAULT_SCENARIO,
      loanPurpose: 'cash_out_refi',
      occupancy: 'investment',
      fico: 680,
      ltv: 75,
      cltv: 75,
      dti: 40,
      loanAmount: 400000,
      reservesMonths: 6,
    },
  },
];

export const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','PR','GU','VI',
];
