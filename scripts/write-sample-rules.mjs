import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cite = (investor, program, document, page) => ({
  investor,
  program,
  document,
  page,
});

const occ = (purchase, rateTerm, cashOut) => ({
  purchase,
  rate_term_refi: rateTerm,
  cash_out_refi: cashOut,
});

const aspireFull = (minFico, maxLoanAmount, pPrt, pCo, sPrt, sCo, iP, iRt, iCo) => ({
  minFico,
  maxLoanAmount,
  maxLtv: {
    primary: occ(pPrt, pPrt, pCo),
    second_home: occ(sPrt, sPrt, sCo),
    investment: occ(iP, iRt, iCo),
  },
});

const aspireDscr = (minFico, maxLoanAmount, minDscr, purchRt, cashOut, propertyGroup = '1_4') => ({
  minFico,
  maxLoanAmount,
  minDscr,
  propertyGroup,
  maxLtv: {
    investment: occ(purchRt, purchRt, cashOut),
  },
});

const simpleGrid = (minFico, maxLoanAmount, purchRt, cashOut, occupancies, extra = {}) => ({
  minFico,
  maxLoanAmount,
  ...extra,
  maxLtv: Object.fromEntries(
    occupancies.map((occupancy) => [occupancy, occ(purchRt, purchRt, cashOut)]),
  ),
});

const ASPIRE = 'Aspire (Redwood Trust)';
const FMC = 'Foundation Mortgage (FMC)';
const MCAN = 'NQM Funding MCAN (FMC 4 label — confirm)';

const aspireExpandedProps = [
  'sfr',
  'pud',
  'condo_warrantable',
  'condo_nonwarrantable',
  'condotel',
  'two_unit',
  'three_four_unit',
];

const usTerritories = ['PR', 'GU', 'VI', 'AS', 'MP'];

const aspireExpandedGeo = (program, document) => ({
  citation: cite(ASPIRE, program, document, '1'),
  ineligibleStates: usTerritories,
  ineligibleCities: [{ state: 'MD', city: 'Baltimore', occupancies: ['investment'] }],
  warnings: [
    {
      state: 'HI',
      message:
        'Hawaii lava zones 1 and 2 are ineligible. Confirm lava zone before relying on this result.',
    },
  ],
});

const fmc10Geo = (program, document, page) => ({
  citation: cite(FMC, program, document, page),
  ineligibleCities: [
    { state: 'MD', city: 'Baltimore' },
    { state: 'PA', city: 'Philadelphia' },
  ],
});

const rules = {
  meta: {
    sample: true,
    title: 'SAMPLE program rules for the borrower scenario checker',
    disclaimer:
      'SAMPLE DATA — not for real loan decisions. Values are a representative subset extracted for software testing. Confirm every rule against the current investor matrix before any live file.',
    schemaVersion: '1.0.0',
    generated: '2026-12-24',
  },
  notes: [
    {
      id: 'sample-only',
      severity: 'warning',
      text: 'This rules file is SAMPLE data for building and testing the checker. Do not use it for real loan decisions.',
    },
    {
      id: 'fmc-7-superseded',
      severity: 'info',
      text: 'FMC 7 Portfolio Closed End Second (01.05.2026) is superseded by FMC 15 Portfolio Closed End Second (05.04.2026). FMC 7 is not modeled.',
    },
    {
      id: 'fmc-15-str-conflict',
      severity: 'warning',
      text: 'FMC 15 Investor DSCR matrix p.3 says short-term rentals are not eligible, while the p.2 overlay allows STR at 75% LTV on Investor DSCR (not on DSCR Plus). The sample applies the p.2 overlay and flags the conflict. Confirm with the investor.',
    },
    {
      id: 'fmc-4-attribution',
      severity: 'warning',
      text: 'Matrices labeled FMC 4 are filed with NQM Funding MCAN based on matching date, geography, and program names. Attribution is unconfirmed.',
    },
    {
      id: 'unidentified-2024',
      severity: 'info',
      text: 'Five 12/01/2024 credit matrices have no issuer named. They are likely outdated and are not modeled.',
    },
    {
      id: 'older-fmc-codes',
      severity: 'info',
      text: 'FMC 1 (11.10.2025), FMC 8 (07/21/2025), and FMC 18 (2025) are older numbered codes. They may still be current for those codes; they are not in this sample subset.',
    },
    {
      id: 'aspire-prepay-conflict',
      severity: 'warning',
      text: 'Aspire Expanded guide p.5 lists loans with prepayment penalties as ineligible, while p.4 and the matrices reference a prepay matrix that was not in the library. Prepay is not evaluated here.',
    },
    {
      id: 'fmc-master-overlays',
      severity: 'warning',
      text: 'The FMC master guide (02.15.2026) includes numbered overlays that can disagree with the product matrices (for example FMC 10 DSCR eligibility and FMC 14 occupancy). This sample follows the product matrices and flags the conflict.',
    },
    {
      id: 'no-agency',
      severity: 'info',
      text: 'No agency (Fannie/Freddie/FHA/VA) guidelines were in the source batch. All modeled programs are non-QM or DSCR.',
    },
    {
      id: 'city-level',
      severity: 'info',
      text: 'Some investors exclude Baltimore City or Philadelphia rather than the whole state. Enter a city when the property is in MD or PA so those locality rules can be applied.',
    },
    {
      id: 'abbreviated-grids',
      severity: 'info',
      text: 'FMC 15 Prime and NQM Funding MCAN Investor DSCR use abbreviated sample grids built from the published example rows. A miss on those programs can mean the sample grid is incomplete, not that the live matrix declines the loan.',
    },
  ],
  programs: [],
};

rules.programs.push({
  id: 'aspire-expanded-full-doc',
  investor: ASPIRE,
  name: 'Expanded Full Doc',
  category: 'income',
  lienPosition: 1,
  source: {
    document: 'Aspire Expanded Matrix (Full Doc) v1.3',
    effective: '2026-08-17',
    companion: 'Aspire Expanded Eligibility Program Guide v1.3',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['full_doc'],
  propertyTypes: aspireExpandedProps,
  minFico: 620,
  minLoanAmount: 100000,
  maxLoanAmount: 4000000,
  minLoanAmountByPropertyType: { two_unit: 150000, three_four_unit: 150000 },
  ltvGrid: {
    citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    rows: [
      aspireFull(720, 1000000, 90, 80, 85, 75, 85, 75, 80),
      aspireFull(700, 1000000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(680, 1000000, 90, 75, 80, 75, 80, 75, 70),
      aspireFull(660, 1000000, 80, 75, 80, 75, 75, 75, 70),
      aspireFull(640, 1000000, 80, 70, 70, 65, null, null, null),
      aspireFull(620, 1000000, 75, null, null, null, null, null, null),
      aspireFull(720, 1500000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(700, 1500000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(680, 1500000, 85, 75, 80, 75, 80, 75, 70),
      aspireFull(660, 1500000, 80, 75, 80, 75, 75, 75, 70),
      aspireFull(640, 1500000, 70, 65, null, null, null, null, null),
      aspireFull(720, 2000000, 85, 80, 85, 75, 85, 75, 75),
      aspireFull(700, 2000000, 85, 80, 85, 75, 80, 75, 75),
      aspireFull(680, 2000000, 80, 75, 80, 75, 80, 70, 70),
      aspireFull(660, 2000000, 80, 75, 80, 75, 70, 70, 65),
      aspireFull(640, 2000000, 65, null, null, null, null, null, null),
      aspireFull(720, 2500000, 80, 80, 80, 75, 80, null, 70),
      aspireFull(700, 2500000, 80, 75, 80, 75, 75, null, 65),
      aspireFull(680, 2500000, 80, 75, 80, 75, 70, null, 60),
      aspireFull(720, 3000000, 80, 70, 80, 65, 80, null, null),
      aspireFull(700, 3000000, 75, 70, 70, 60, null, null, null),
      aspireFull(680, 3000000, 70, 65, null, null, null, null, null),
      aspireFull(720, 4000000, 70, 70, null, null, null, null, null),
    ],
  },
  reserves: {
    citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    zeroIfLtvAtOrBelow: 65,
    rules: [
      { months: 3, when: { maxLoanAmount: 1000000 } },
      { months: 6, when: { maxLoanAmount: 1500000 } },
      { months: 9, when: { maxLoanAmount: 2500000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    minSeasoningMonths: 24,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: aspireExpandedGeo('Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3'),
  dti: {
    citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Eligibility Program Guide v1.3', '13'),
    maxDti: 55,
    firstTimeHomebuyerMaxDti: 50,
  },
  occupancyOverlays: [
    {
      occupancy: 'second_home',
      maxUnits: 1,
      citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    },
  ],
  propertyOverlays: [
    {
      propertyType: 'condo_nonwarrantable',
      ltvReductionPct: 5,
      maxLtv: 80,
      citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    },
    {
      propertyType: 'condotel',
      ltvReductionPct: 10,
      maxLtv: 80,
      maxLoanAmount: 1500000,
      citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    },
  ],
  flags: {
    citation: cite(ASPIRE, 'Expanded Full Doc', 'Aspire Expanded Matrix (Full Doc) v1.3', '1'),
    firstTimeHomebuyerEligible: true,
    firstTimeInvestorEligible: false,
  },
});

rules.programs.push({
  id: 'aspire-expanded-alt-doc',
  investor: ASPIRE,
  name: 'Expanded Alt Doc',
  category: 'income',
  lienPosition: 1,
  source: {
    document: 'Aspire Expanded Matrix (Alt Doc) v1.3',
    effective: '2026-08-17',
    companion: 'Aspire Expanded Eligibility Program Guide v1.3',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['bank_statement', 'pnl', 'asset_depletion', 'asset_utilization', 'wvoe', 'form_1099'],
  propertyTypes: aspireExpandedProps,
  minFico: 620,
  minLoanAmount: 100000,
  maxLoanAmount: 4000000,
  minLoanAmountByPropertyType: { two_unit: 150000, three_four_unit: 150000 },
  ltvGrid: {
    citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    rows: [
      aspireFull(720, 1000000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(700, 1000000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(680, 1000000, 90, 75, 80, 75, 80, 70, 70),
      aspireFull(660, 1000000, 80, 75, 80, 75, 75, 70, 70),
      aspireFull(640, 1000000, 70, null, 65, 60, null, null, null),
      aspireFull(620, 1000000, 70, null, null, null, null, null, null),
      aspireFull(720, 1500000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(700, 1500000, 90, 80, 85, 75, 85, 75, 75),
      aspireFull(680, 1500000, 85, 75, 80, 75, 80, 70, 70),
      aspireFull(660, 1500000, 80, 75, 80, 75, 75, 70, 70),
      aspireFull(720, 2000000, 85, 80, 85, 75, 85, 75, 75),
      aspireFull(700, 2000000, 85, 80, 85, 75, 80, 75, 75),
      aspireFull(680, 2000000, 80, 75, 80, 75, 75, 70, 70),
      aspireFull(660, 2000000, 80, 75, 80, 75, 70, 70, 65),
      aspireFull(720, 2500000, 80, 80, 80, 75, 80, null, 60),
      aspireFull(700, 2500000, 80, 75, 80, 75, 70, null, 60),
      aspireFull(680, 2500000, 80, 75, 80, 75, null, null, null),
      aspireFull(720, 3000000, 75, 65, 80, null, 80, null, null),
      aspireFull(700, 3000000, 75, 65, null, null, null, null, null),
      aspireFull(680, 3000000, 70, 65, null, null, null, null, null),
      aspireFull(720, 4000000, 70, 70, null, null, null, null, null),
    ],
  },
  reserves: {
    citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    zeroIfLtvAtOrBelow: 65,
    rules: [
      { months: 3, when: { maxLoanAmount: 1000000 } },
      { months: 6, when: { maxLoanAmount: 1500000 } },
      { months: 9, when: { maxLoanAmount: 2500000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    minSeasoningMonths: 24,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: aspireExpandedGeo('Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3'),
  dti: {
    citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Eligibility Program Guide v1.3', '13'),
    maxDti: 55,
    firstTimeHomebuyerMaxDti: 50,
  },
  occupancyOverlays: [
    {
      occupancy: 'second_home',
      maxUnits: 1,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
  ],
  propertyOverlays: [
    {
      propertyType: 'condo_nonwarrantable',
      ltvReductionPct: 5,
      maxLtv: 80,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
    {
      propertyType: 'condotel',
      ltvReductionPct: 10,
      maxLtv: 80,
      maxLoanAmount: 1500000,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
  ],
  docTypeOverlays: [
    {
      docType: 'pnl',
      minFico: 700,
      maxLtv: 80,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
    {
      docType: 'asset_depletion',
      minFico: 660,
      maxLtv: 80,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
    {
      docType: 'asset_utilization',
      minFico: 660,
      maxLtv: 80,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
    {
      docType: 'wvoe',
      minFico: 660,
      citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    },
  ],
  flags: {
    citation: cite(ASPIRE, 'Expanded Alt Doc', 'Aspire Expanded Matrix (Alt Doc) v1.3', '1'),
    firstTimeHomebuyerEligible: true,
    firstTimeInvestorEligible: false,
  },
});

rules.programs.push({
  id: 'aspire-dscr',
  investor: ASPIRE,
  name: 'DSCR',
  category: 'dscr',
  lienPosition: 1,
  source: {
    document: 'Aspire DSCR Matrix v1.4',
    effective: '2026-08-17',
    companion: 'Aspire DSCR Eligibility Program Guide v1.4',
  },
  occupancies: ['investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['dscr'],
  propertyTypes: [
    'sfr',
    'pud',
    'condo_warrantable',
    'condo_nonwarrantable',
    'condotel',
    'two_unit',
    'three_four_unit',
    'five_eight_unit',
  ],
  minFico: 640,
  minLoanAmount: 100000,
  maxLoanAmount: 3000000,
  minLoanAmountByPropertyType: {
    two_unit: 150000,
    three_four_unit: 150000,
    five_eight_unit: 400000,
  },
  maxLoanAmountByPropertyType: { five_eight_unit: 2000000 },
  subordinateFinancingAllowed: false,
  ltvGrid: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    rows: [
      aspireDscr(720, 1500000, 1.0, 80, 75),
      aspireDscr(700, 1500000, 1.0, 80, 75),
      aspireDscr(680, 1500000, 1.0, 75, 75),
      aspireDscr(660, 1500000, 1.0, 75, 75),
      aspireDscr(640, 1500000, 1.0, 70, 70),
      aspireDscr(720, 2500000, 1.0, 80, 75),
      aspireDscr(700, 2500000, 1.0, 80, 75),
      aspireDscr(680, 2500000, 1.0, 75, 75),
      aspireDscr(660, 2500000, 1.0, 75, 75),
      aspireDscr(640, 2500000, 1.0, 70, 70),
      aspireDscr(720, 3000000, 1.0, 75, 75),
      aspireDscr(700, 3000000, 1.0, 75, 75),
      aspireDscr(680, 3000000, 1.0, null, null),
      aspireDscr(660, 3000000, 1.0, null, null),
      aspireDscr(640, 3000000, 1.0, null, null),
      { ...aspireDscr(720, 1500000, 0.75, 75, null), maxDscr: 0.999 },
      { ...aspireDscr(700, 1500000, 0.75, 70, null), maxDscr: 0.999 },
      { ...aspireDscr(680, 1500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(660, 1500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(640, 1500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(720, 2500000, 0.75, 60, null), maxDscr: 0.999 },
      { ...aspireDscr(700, 2500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(680, 2500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(660, 2500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(640, 2500000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(720, 3000000, 0.75, 60, null), maxDscr: 0.999 },
      { ...aspireDscr(700, 3000000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(680, 3000000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(660, 3000000, 0.75, null, null), maxDscr: 0.999 },
      { ...aspireDscr(640, 3000000, 0.75, null, null), maxDscr: 0.999 },
      aspireDscr(700, 1500000, 1.0, 75, 65, '5_8'),
      aspireDscr(700, 2000000, 1.0, 70, 65, '5_8'),
    ],
  },
  reserves: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    rules: [
      { months: 9, when: { borrowerResidencies: ['foreign_national'] } },
      { months: 6, when: { propertyGroups: ['5_8'], maxLoanAmount: 1500000 } },
      { months: 9, when: { propertyGroups: ['5_8'] } },
      { months: 3, when: { maxLoanAmount: 1500000 } },
      { months: 6, when: { minLoanAmount: 1500001, maxLoanAmount: 2500000 } },
      { months: 9, when: { minLoanAmount: 2500001 } },
    ],
  },
  credit: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Eligibility Program Guide v1.4', '20-21'),
    minSeasoningMonths: 24,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Eligibility Program Guide v1.4', '7'),
    ineligibleStates: usTerritories,
    ineligibleCities: [
      { state: 'MD', city: 'Baltimore' },
      { state: 'PA', city: 'Philadelphia' },
    ],
    warnings: [
      {
        state: 'HI',
        message:
          'Hawaii lava zones 1 and 2 are ineligible. Confirm lava zone before relying on this result.',
      },
    ],
  },
  dscr: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    minDscr: 0.75,
    firstTimeInvestorMinDscr: 1.0,
    shortTermRentalMinDscr: 1.0,
  },
  propertyOverlays: [
    {
      propertyType: 'condo_nonwarrantable',
      ltvReductionPct: 5,
      citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    },
    {
      propertyType: 'condotel',
      ltvReductionPct: 10,
      maxLoanAmount: 1500000,
      citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    },
  ],
  flags: {
    citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    firstTimeHomebuyerEligible: false,
    firstTimeInvestorEligible: true,
    firstTimeInvestorMinFico: 700,
    firstTimeInvestorMinDscr: 1.0,
    shortTermRentalEligible: true,
    shortTermRentalMaxLtv: 75,
    shortTermRentalMaxLtvPurchase: 75,
    shortTermRentalMaxLtvRefinance: 70,
    shortTermRentalMinFico: 700,
    shortTermRentalMinDscr: 1.0,
    shortTermRentalLtvReductionPct: 5,
    shortTermRentalMaxUnits: 1,
  },
  borrowerOverlays: [
    {
      residency: 'non_permanent_resident',
      minFico: 680,
      maxLtvPurchase: 75,
      maxLtvRefinance: 75,
      maxLtvCashOut: 70,
      citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    },
    {
      residency: 'foreign_national',
      minDscr: 1.0,
      minReservesMonths: 9,
      maxLtvPurchase: 65,
      maxLtvRefinance: 65,
      maxLtvCashOut: 60,
      propertyGroups: ['1_unit', '2_4'],
      citation: cite(ASPIRE, 'DSCR', 'Aspire DSCR Matrix v1.4', '1'),
    },
  ],
});

const fmc10Occ = ['primary', 'second_home', 'investment'];
const fmc10Props = [
  'sfr',
  'condo_warrantable',
  'condo_nonwarrantable',
  'condotel',
  'two_unit',
  'three_four_unit',
  'coop',
];

function fmc10Income(id, name, docTypes, page) {
  return {
    id,
    investor: FMC,
    name,
    category: 'income',
    lienPosition: 1,
    source: {
      document: 'FMC 10 Program Eligibility & Credit Matrices',
      effective: '2026-04-23',
    },
    occupancies: fmc10Occ,
    purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
    docTypes,
    propertyTypes: fmc10Props,
    minFico: 660,
    minLoanAmount: 125000,
    maxLoanAmount: 3000000,
    ltvGrid: {
      citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      rows: [
        simpleGrid(720, 3000000, 85, 80, fmc10Occ),
        simpleGrid(700, 3000000, 80, 80, fmc10Occ),
        simpleGrid(680, 3000000, 80, 75, fmc10Occ),
        simpleGrid(660, 3000000, 70, 70, fmc10Occ),
      ],
    },
    reserves: {
      citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      rules: [
        { months: 0, when: { purposes: ['rate_term_refi'], maxLtv: 65 } },
        { months: 3, when: { maxLoanAmount: 999999 } },
        { months: 6, when: { maxLoanAmount: 1500000 } },
        { months: 9 },
      ],
    },
    credit: {
      citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      minSeasoningMonths: 36,
      allowedMortgageLates: ['none', '1x30x12'],
    },
    geography: fmc10Geo(name, 'FMC 10 Program Eligibility & Credit Matrices', page),
    dti: {
      citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      maxDti: 50,
      firstTimeHomebuyerMaxDti: 45,
    },
    occupancyOverlays: [
      {
        occupancy: 'second_home',
        maxLtv: 80,
        maxUnits: 1,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
      {
        occupancy: 'investment',
        maxLtv: 80,
        minFicoIfLtvAbove: { ltv: 75, minFico: 700 },
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
    ],
    propertyOverlays: [
      {
        propertyType: 'condo_warrantable',
        maxLtv: 85,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
      {
        propertyType: 'condo_nonwarrantable',
        maxLtv: 80,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
      {
        propertyType: 'two_unit',
        maxLtv: 80,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
      {
        propertyType: 'three_four_unit',
        maxLtv: 80,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
      {
        propertyType: 'condotel',
        maxLoanAmount: 1000000,
        citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      },
    ],
    flags: {
      citation: cite(FMC, name, 'FMC 10 Program Eligibility & Credit Matrices', page),
      firstTimeHomebuyerEligible: true,
    },
  };
}

rules.programs.push(fmc10Income('fmc-10-full-doc', 'FMC 10 Full Doc', ['full_doc'], '2'));
const fmc10Alt = fmc10Income(
  'fmc-10-alt-doc',
  'FMC 10 Alt Doc',
  ['bank_statement', 'pnl', 'asset_depletion', 'asset_utilization', 'wvoe', 'form_1099'],
  '1',
);
fmc10Alt.docTypeOverlays = [
  {
    docType: 'wvoe',
    minFico: 680,
    occupancies: ['primary'],
    citation: cite(FMC, 'FMC 10 Alt Doc', 'FMC 10 Program Eligibility & Credit Matrices', '1'),
  },
  {
    docType: 'pnl',
    maxLoanAmount: 2000000,
    citation: cite(FMC, 'FMC 10 Alt Doc', 'FMC 10 Program Eligibility & Credit Matrices', '1'),
  },
  {
    docType: 'asset_depletion',
    maxLtv: 80,
    citation: cite(FMC, 'FMC 10 Alt Doc', 'FMC 10 Program Eligibility & Credit Matrices', '1'),
  },
  {
    docType: 'asset_utilization',
    maxLtv: 80,
    citation: cite(FMC, 'FMC 10 Alt Doc', 'FMC 10 Program Eligibility & Credit Matrices', '1'),
  },
];
rules.programs.push(fmc10Alt);

rules.programs.push({
  id: 'fmc-10-dscr',
  investor: FMC,
  name: 'FMC 10 DSCR Investor',
  category: 'dscr',
  lienPosition: 1,
  source: {
    document: 'FMC 10 Program Eligibility & Credit Matrices',
    effective: '2026-04-23',
  },
  occupancies: ['investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['dscr'],
  propertyTypes: [
    'sfr',
    'condo_warrantable',
    'condo_nonwarrantable',
    'condotel',
    'two_unit',
    'three_four_unit',
  ],
  minFico: 700,
  minLoanAmount: 100000,
  maxLoanAmount: 3000000,
  subordinateFinancingAllowed: false,
  ltvGrid: {
    citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    rows: [
      {
        ...simpleGrid(700, 3000000, 80, 75, ['investment']),
        minDscr: 1.0,
      },
      {
        ...simpleGrid(720, 1500000, 75, 70, ['investment']),
        minDscr: 0.8,
        maxDscr: 0.999,
      },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    rules: [
      { months: 12, when: { minDscr: 0 } },
      { months: 3, when: { maxLoanAmount: 999999 } },
      { months: 6, when: { maxLoanAmount: 1500000 } },
      { months: 9 },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    minSeasoningMonths: 36,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: fmc10Geo('FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
  dscr: {
    citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    minDscr: 0.8,
    firstTimeInvestorMinDscr: 1.0,
  },
  propertyOverlays: [
    {
      propertyType: 'condo_warrantable',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    },
    {
      propertyType: 'condo_nonwarrantable',
      maxLtv: 75,
      citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    },
    {
      propertyType: 'two_unit',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    },
    {
      propertyType: 'three_four_unit',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    },
  ],
  flags: {
    citation: cite(FMC, 'FMC 10 DSCR Investor', 'FMC 10 Program Eligibility & Credit Matrices', '3'),
    firstTimeHomebuyerEligible: false,
    firstTimeInvestorEligible: true,
    firstTimeInvestorMinDscr: 1.0,
    shortTermRentalEligible: true,
    shortTermRentalLtvReductionPct: 5,
  },
});

const fmc10Dscr = rules.programs.find((program) => program.id === 'fmc-10-dscr');
fmc10Dscr.reserves.rules = [
  { months: 12, when: { firstTimeInvestor: true } },
  { months: 3, when: { maxLoanAmount: 999999 } },
  { months: 6, when: { maxLoanAmount: 1500000 } },
  { months: 9 },
];

rules.programs.push({
  id: 'fmc-15-investor-dscr',
  investor: FMC,
  name: 'FMC 15 Investor DSCR',
  category: 'dscr',
  lienPosition: 1,
  source: {
    document: 'FMC 15 Investor DSCR / DSCR Plus Matrix',
    effective: '2026-05-04',
  },
  occupancies: ['investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['dscr'],
  propertyTypes: ['sfr', 'pud', 'condo_warrantable', 'condo_nonwarrantable', 'two_unit', 'three_four_unit'],
  minFico: 620,
  minLoanAmount: 100000,
  maxLoanAmount: 3000000,
  ltvGrid: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '1'),
    rows: [
      { minFico: 740, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(85, 85, 75) } },
      { minFico: 740, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 75) } },
      { minFico: 740, maxLoanAmount: 2500000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 65) } },
      { minFico: 740, maxLoanAmount: 3000000, minDscr: 1.0, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 720, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 75) } },
      { minFico: 720, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 75) } },
      { minFico: 720, maxLoanAmount: 2500000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 65) } },
      { minFico: 720, maxLoanAmount: 3000000, minDscr: 1.0, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 700, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 75) } },
      { minFico: 700, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(75, 75, 65) } },
      { minFico: 700, maxLoanAmount: 2500000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 60) } },
      { minFico: 700, maxLoanAmount: 3000000, minDscr: 1.0, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 660, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 70) } },
      { minFico: 660, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 65) } },
      { minFico: 660, maxLoanAmount: 2500000, minDscr: 1.0, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 640, maxLoanAmount: 1000000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 70) } },
      { minFico: 640, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(75, 75, 70) } },
      { minFico: 640, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 65) } },
      { minFico: 620, maxLoanAmount: 1000000, minDscr: 1.0, maxLtv: { investment: occ(75, 75, 70) } },
      { minFico: 620, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, null) } },
      { minFico: 620, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 720, maxLoanAmount: 2000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(75, 75, 70) } },
      { minFico: 700, maxLoanAmount: 2000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(65, 65, null) } },
      { minFico: 680, maxLoanAmount: 1500000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(70, 70, null) } },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '3'),
    rules: [
      { months: 0, when: { maxLoanAmount: 1499999, maxLtv: 69.99, minDscr: 1.0 } },
      { months: 6, when: { maxLoanAmount: 1499999, minLtv: 70, minDscr: 1.0 } },
      { months: 9, when: { minLoanAmount: 1500000, minDscr: 1.0 } },
      { months: 6, when: { maxLoanAmount: 1499999, maxDscr: 0.999 } },
      { months: 9, when: { minLoanAmount: 1500000, maxDscr: 0.999 } },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '2'),
    minSeasoningMonths: 36,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '3'),
    warnings: [
      {
        state: 'GA',
        message: 'Confirm entity-closing requirements for Georgia investor loans on this matrix.',
      },
    ],
  },
  dscr: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '1'),
    minDscr: 0.75,
    firstTimeInvestorMinDscr: 1.0,
  },
  propertyOverlays: [
    {
      propertyType: 'condo_warrantable',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '2'),
    },
    {
      propertyType: 'condo_nonwarrantable',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '2'),
    },
  ],
  flags: {
    citation: cite(FMC, 'FMC 15 Investor DSCR', 'FMC 15 Investor DSCR / DSCR Plus Matrix', '2'),
    firstTimeHomebuyerEligible: true,
    firstTimeInvestorEligible: true,
    firstTimeInvestorMinFico: 680,
    firstTimeInvestorMinDscr: 1.0,
    shortTermRentalEligible: true,
    shortTermRentalMaxLtv: 75,
  },
});

rules.programs.push({
  id: 'fmc-15-prime',
  investor: FMC,
  name: 'FMC 15 Prime',
  category: 'income',
  lienPosition: 1,
  source: {
    document: 'FMC 15 Prime / Prime Plus Matrix',
    effective: '2026-05-04',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['full_doc', 'bank_statement', 'form_1099', 'pnl', 'wvoe', 'asset_utilization'],
  propertyTypes: ['sfr', 'pud', 'condo_warrantable', 'two_unit', 'three_four_unit', 'coop'],
  minFico: 660,
  minLoanAmount: 125000,
  maxLoanAmount: 3500000,
  ltvGrid: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '1'),
    rows: [
      { minFico: 720, maxLoanAmount: 1500000, maxLtv: { primary: occ(90, 85, 80), second_home: occ(80, 80, 75), investment: occ(80, 80, 75) } },
      { minFico: 700, maxLoanAmount: 1000000, maxLtv: { primary: occ(90, 85, 80), second_home: occ(80, 80, 75), investment: occ(80, 80, 75) } },
      { minFico: 700, maxLoanAmount: 1500000, maxLtv: { primary: occ(85, 85, 80), second_home: occ(80, 80, 75), investment: occ(80, 80, 75) } },
      { minFico: 680, maxLoanAmount: 2000000, maxLtv: { primary: occ(85, 85, 75), second_home: occ(75, 75, 70), investment: occ(75, 75, 70) } },
      { minFico: 660, maxLoanAmount: 2000000, maxLtv: { primary: occ(85, 80, 70), second_home: occ(75, 75, 70), investment: occ(80, 75, 70) } },
      { minFico: 700, maxLoanAmount: 3000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(70, 70, 65), investment: occ(70, 70, null) } },
      { minFico: 720, maxLoanAmount: 3000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(70, 70, 65), investment: occ(70, 70, null) } },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    rules: [
      { months: 0, when: { purposes: ['rate_term_refi'], maxLtv: 60 } },
      { months: 3, when: { docTypes: ['full_doc', 'form_1099'] } },
      { months: 6, when: { docTypes: ['bank_statement', 'pnl', 'wvoe', 'asset_utilization'] } },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '4'),
    minSeasoningMonths: 48,
    allowedMortgageLates: ['none'],
  },
  geography: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
  },
  dti: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    maxDti: 50,
    maxDtiIfLtvAbove: { ltv: 85, maxDti: 45 },
  },
  occupancyOverlays: [
    {
      occupancy: 'second_home',
      maxUnits: 1,
      citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    },
  ],
  docTypeOverlays: [
    {
      docType: 'pnl',
      minFico: 680,
      maxLtv: 80,
      maxLoanAmount: 2000000,
      occupancies: ['primary'],
      citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    },
    {
      docType: 'wvoe',
      minFico: 680,
      maxLtv: 80,
      maxLoanAmount: 1500000,
      occupancies: ['primary'],
      citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    },
  ],
  flags: {
    citation: cite(FMC, 'FMC 15 Prime', 'FMC 15 Prime / Prime Plus Matrix', '3'),
    shortTermRentalEligible: false,
  },
});

rules.programs.push({
  id: 'fmc-15-ces',
  investor: FMC,
  name: 'FMC 15 Portfolio Closed End Second',
  category: 'closed_end_second',
  lienPosition: 2,
  source: {
    document: 'FMC 15 Portfolio Closed End Second Matrix',
    effective: '2026-05-04',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['full_doc', 'form_1099', 'bank_statement', 'pnl', 'wvoe', 'dscr'],
  propertyTypes: ['sfr', 'pud', 'condo_warrantable', 'two_unit', 'three_four_unit'],
  minFico: 680,
  minLoanAmount: 150000,
  maxLoanAmount: 750000,
  ltvGrid: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    rows: [
      {
        minFico: 700,
        minLoanAmount: 150000,
        maxLoanAmount: 350000,
        docTypes: ['full_doc', 'form_1099'],
        maxLtv: { primary: occ(90, 90, 90), second_home: occ(80, 80, 80), investment: occ(80, 80, 80) },
      },
      {
        minFico: 700,
        minLoanAmount: 150000,
        maxLoanAmount: 350000,
        docTypes: ['full_doc', 'form_1099', 'bank_statement', 'pnl', 'wvoe'],
        maxLtv: { primary: occ(85, 85, 85), second_home: occ(80, 80, 80), investment: occ(80, 80, 80) },
      },
      {
        minFico: 680,
        minLoanAmount: 150000,
        maxLoanAmount: 350000,
        docTypes: ['full_doc', 'form_1099', 'bank_statement', 'pnl', 'wvoe'],
        maxLtv: { primary: occ(80, 80, 80), second_home: occ(75, 75, 75), investment: occ(75, 75, 75) },
      },
      {
        minFico: 720,
        minLoanAmount: 350001,
        maxLoanAmount: 500000,
        docTypes: ['full_doc', 'form_1099'],
        maxLtv: { primary: occ(80, 80, 80), second_home: occ(75, 75, 75), investment: occ(70, 70, 70) },
      },
      {
        minFico: 700,
        minLoanAmount: 350001,
        maxLoanAmount: 500000,
        docTypes: ['full_doc', 'form_1099', 'bank_statement', 'pnl', 'wvoe'],
        maxLtv: { primary: occ(80, 80, 80), second_home: occ(75, 75, 75), investment: occ(70, 70, 70) },
      },
      {
        minFico: 720,
        minLoanAmount: 500001,
        maxLoanAmount: 750000,
        docTypes: ['full_doc', 'form_1099', 'bank_statement', 'pnl', 'wvoe'],
        maxLtv: { primary: occ(75, 75, 75), second_home: occ(70, 70, 70), investment: occ(65, 65, 65) },
      },
      {
        minFico: 720,
        minLoanAmount: 150000,
        maxLoanAmount: 350000,
        minDscr: 1.0,
        docTypes: ['dscr'],
        maxLtv: { investment: occ(75, 75, 75) },
      },
      {
        minFico: 700,
        minLoanAmount: 150000,
        maxLoanAmount: 350000,
        minDscr: 1.0,
        docTypes: ['dscr'],
        maxLtv: { investment: occ(70, 70, 70) },
      },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    rules: [
      { months: 3, when: { purposes: ['rate_term_refi'] } },
      { months: 0 },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    minSeasoningMonths: 48,
    allowedMortgageLates: ['none'],
  },
  geography: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    warnings: [
      {
        state: 'TX',
        message: 'Texas 50(a)(5) transactions are ineligible on this closed-end second program.',
      },
    ],
  },
  dti: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    maxDti: 50,
  },
  dscr: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    minDscr: 1.0,
  },
  propertyOverlays: [
    {
      propertyType: 'condo_warrantable',
      maxLtv: 80,
      citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    },
    {
      propertyType: 'three_four_unit',
      maxLtv: 75,
      citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    },
  ],
  docTypeOverlays: [
    {
      docType: 'bank_statement',
      maxLtv: 85,
      citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    },
    {
      docType: 'pnl',
      maxLtv: 70,
      occupancies: ['primary'],
      citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    },
    {
      docType: 'wvoe',
      maxLtv: 70,
      citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '1'),
    },
  ],
  flags: {
    citation: cite(FMC, 'FMC 15 Portfolio CES', 'FMC 15 Portfolio Closed End Second Matrix', '2'),
    shortTermRentalEligible: false,
  },
});

rules.programs.push({
  id: 'fmc-16-nonqm-full-doc',
  investor: FMC,
  name: 'FMC 16 NonQM Full Doc',
  category: 'income',
  lienPosition: 1,
  source: {
    document: 'FMC 16 NonQM Matrix',
    effective: '2026-04-14',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['full_doc', 'bank_statement', 'form_1099'],
  propertyTypes: [
    'sfr',
    'condo_warrantable',
    'condo_nonwarrantable',
    'condotel',
    'two_unit',
    'three_four_unit',
  ],
  minFico: 620,
  minLoanAmount: 100000,
  maxLoanAmount: 4000000,
  ltvGrid: {
    citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    rows: [
      { minFico: 720, maxLoanAmount: 1000000, maxLtv: { primary: occ(90, 90, 80), second_home: occ(90, 90, 80), investment: occ(85, 85, 80) } },
      { minFico: 700, maxLoanAmount: 1000000, maxLtv: { primary: occ(90, 90, 80), second_home: occ(90, 90, 80), investment: occ(85, 85, 80) } },
      { minFico: 680, maxLoanAmount: 1000000, maxLtv: { primary: occ(90, 90, 80), second_home: occ(90, 90, 80), investment: occ(80, 80, 75) } },
      { minFico: 660, maxLoanAmount: 1000000, maxLtv: { primary: occ(80, 80, 75), second_home: occ(80, 80, 75), investment: occ(80, 80, 75) } },
      { minFico: 640, maxLoanAmount: 1000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(80, 80, 70), investment: occ(75, 75, 70) } },
      { minFico: 620, maxLoanAmount: 1000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(80, 80, 70), investment: occ(75, 75, 70) } },
      { minFico: 720, maxLoanAmount: 1500000, maxLtv: { primary: occ(90, 90, 80), second_home: occ(90, 90, 80), investment: occ(85, 85, 80) } },
      { minFico: 720, maxLoanAmount: 4000000, maxLtv: { primary: occ(70, 70, 50), second_home: occ(70, 70, 50), investment: occ(70, 70, 50) } },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    rules: [
      { months: 6, when: { maxLoanAmount: 1000000 } },
      { months: 9, when: { maxLoanAmount: 1500000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    minSeasoningMonths: 36,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: {
    citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
  },
  dti: {
    citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    maxDti: 50,
  },
  occupancyOverlays: [
    {
      occupancy: 'second_home',
      maxUnits: 1,
      citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    },
  ],
  propertyOverlays: [
    {
      propertyType: 'condo_warrantable',
      maxLtv: 90,
      citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    },
    {
      propertyType: 'condo_nonwarrantable',
      maxLtv: 85,
      citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    },
    {
      propertyType: 'two_unit',
      maxLtv: 85,
      citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    },
    {
      propertyType: 'three_four_unit',
      maxLtv: 85,
      citation: cite(FMC, 'FMC 16 NonQM Full Doc', 'FMC 16 NonQM Matrix', '1'),
    },
  ],
});

rules.programs.push({
  id: 'fmc-16-nonqm-dscr',
  investor: FMC,
  name: 'FMC 16 NonQM DSCR',
  category: 'dscr',
  lienPosition: 1,
  source: {
    document: 'FMC 16 NonQM Matrix',
    effective: '2026-04-14',
  },
  occupancies: ['investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['dscr'],
  propertyTypes: [
    'sfr',
    'condo_warrantable',
    'condo_nonwarrantable',
    'condotel',
    'two_unit',
    'three_four_unit',
  ],
  minFico: 620,
  minLoanAmount: 100000,
  maxLoanAmount: 4000000,
  ltvGrid: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
    rows: [
      { minFico: 720, maxLoanAmount: 1000000, minDscr: 1.0, maxLtv: { investment: occ(85, 85, 80) } },
      { minFico: 680, maxLoanAmount: 1000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(80, 80, 70) } },
      { minFico: 700, maxLoanAmount: 3000000, minDscr: 0.0, maxDscr: 0.749, maxLtv: { investment: occ(80, 80, 70) } },
    ],
  },
  reserves: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
    rules: [
      { months: 6, when: { maxLoanAmount: 1000000 } },
      { months: 9, when: { maxLoanAmount: 1500000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
    minSeasoningMonths: 36,
    allowedMortgageLates: ['none'],
  },
  geography: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
  },
  dscr: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
    minDscr: 0.0,
    firstTimeInvestorMinDscr: 1.0,
  },
  flags: {
    citation: cite(FMC, 'FMC 16 NonQM DSCR', 'FMC 16 NonQM Matrix', '1'),
    firstTimeInvestorEligible: true,
    firstTimeInvestorMinFico: 660,
    shortTermRentalEligible: true,
    shortTermRentalMaxLtv: 80,
  },
});

rules.programs.push({
  id: 'mcan-prime',
  investor: MCAN,
  name: 'Prime',
  category: 'income',
  lienPosition: 1,
  source: {
    document: 'FMC 4 Program Matrices (attributed to NQM Funding MCAN)',
    effective: '2026-05-15',
    companion: 'NQM Funding MCAN Underwriting Guidelines',
  },
  occupancies: ['primary', 'second_home', 'investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['full_doc', 'bank_statement', 'form_1099'],
  propertyTypes: ['sfr', 'pud', 'condo_warrantable', 'two_unit', 'three_four_unit', 'coop'],
  minFico: 660,
  minLoanAmount: 100000,
  maxLoanAmount: 3500000,
  ltvGrid: {
    citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '4'),
    rows: [
      { minFico: 760, maxLoanAmount: 2000000, maxLtv: { primary: occ(90, 90, 80), second_home: occ(85, 85, 80), investment: occ(85, 85, 80) } },
      { minFico: 760, maxLoanAmount: 2500000, maxLtv: { primary: occ(80, 80, 75), second_home: occ(80, 80, 75), investment: occ(80, 80, 75) } },
      { minFico: 760, maxLoanAmount: 3000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(75, 75, 70), investment: occ(75, 75, 70) } },
      { minFico: 760, maxLoanAmount: 3500000, maxLtv: { primary: occ(75, 75, 70), second_home: occ(70, 70, 65), investment: occ(70, 70, 65) } },
      { minFico: 660, maxLoanAmount: 1000000, maxLtv: { primary: occ(80, 80, 70), second_home: occ(75, 75, 70), investment: occ(75, 75, 70) } },
      { minFico: 660, maxLoanAmount: 1500000, maxLtv: { primary: occ(75, 75, 65), second_home: occ(70, 70, 65), investment: occ(70, 70, 65) } },
      { minFico: 660, maxLoanAmount: 2000000, maxLtv: { primary: occ(70, 70, 65), second_home: occ(70, 70, 60), investment: occ(70, 70, 60) } },
      { minFico: 660, maxLoanAmount: 2500000, maxLtv: { primary: occ(70, 70, 60), second_home: occ(65, 65, 60), investment: occ(65, 65, 60) } },
    ],
  },
  reserves: {
    citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    rules: [
      { months: 3, when: { maxLoanAmount: 500000, maxLtv: 80 } },
      { months: 6, when: { maxLoanAmount: 500000 } },
      { months: 6, when: { maxLoanAmount: 1500000 } },
      { months: 9, when: { maxLoanAmount: 2500000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    minSeasoningMonths: 48,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: {
    citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '1'),
    ineligibleStates: usTerritories,
    ineligibleCities: [{ state: 'MD', city: 'Baltimore' }],
    warnings: [
      {
        state: 'DC',
        message: 'DC investment properties are ineligible. Confirm occupancy before relying on this result.',
      },
      {
        state: 'NY',
        message: 'Orange County, NY is ineligible. Confirm county before relying on this result.',
      },
    ],
  },
  dti: {
    citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    maxDti: 50,
  },
  occupancyOverlays: [
    {
      occupancy: 'second_home',
      maxUnits: 1,
      citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '4'),
    },
  ],
  propertyOverlays: [
    {
      propertyType: 'condo_warrantable',
      maxLtv: 85,
      citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    },
    {
      propertyType: 'two_unit',
      maxLtv: 85,
      citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    },
    {
      propertyType: 'three_four_unit',
      maxLtv: 85,
      citation: cite(MCAN, 'Prime', 'FMC 4 Program Matrices', '5'),
    },
  ],
});

rules.programs.push({
  id: 'mcan-investor-dscr',
  investor: MCAN,
  name: 'Investor DSCR',
  category: 'dscr',
  lienPosition: 1,
  source: {
    document: 'FMC 4 Program Matrices (attributed to NQM Funding MCAN)',
    effective: '2026-05-15',
    companion: 'NQM Funding MCAN Underwriting Guidelines',
  },
  occupancies: ['investment'],
  purposes: ['purchase', 'rate_term_refi', 'cash_out_refi'],
  docTypes: ['dscr'],
  propertyTypes: [
    'sfr',
    'pud',
    'condo_warrantable',
    'condo_nonwarrantable',
    'condotel',
    'two_unit',
    'three_four_unit',
  ],
  minFico: 660,
  minLoanAmount: 75000,
  maxLoanAmount: 3000000,
  ltvGrid: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '19'),
    rows: [
      { minFico: 720, maxLoanAmount: 100000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 65) } },
      { minFico: 720, maxLoanAmount: 150000, minDscr: 1.0, maxLtv: { investment: occ(80, 80, 75) } },
      { minFico: 720, maxLoanAmount: 1000000, minDscr: 1.0, maxLtv: { investment: occ(85, 80, 75) } },
      { minFico: 720, maxLoanAmount: 1500000, minDscr: 1.0, maxLtv: { investment: occ(85, 75, 70) } },
      { minFico: 720, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(75, 75, 60) } },
      { minFico: 720, maxLoanAmount: 3000000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 60) } },
      { minFico: 660, maxLoanAmount: 1000000, minDscr: 1.0, maxLtv: { investment: occ(70, 70, 60) } },
      { minFico: 660, maxLoanAmount: 2000000, minDscr: 1.0, maxLtv: { investment: occ(65, 55, 50) } },
      { minFico: 740, maxLoanAmount: 1000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(75, 75, 70) } },
      { minFico: 740, maxLoanAmount: 2000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(75, 75, 60) } },
      { minFico: 680, maxLoanAmount: 1000000, minDscr: 0.75, maxDscr: 0.999, maxLtv: { investment: occ(65, 65, 60) } },
    ],
  },
  reserves: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '20'),
    rules: [
      { months: 3, when: { maxLoanAmount: 500000, maxLtv: 80 } },
      { months: 6, when: { maxLoanAmount: 500000 } },
      { months: 6, when: { maxLoanAmount: 2000000 } },
      { months: 12 },
    ],
  },
  credit: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '20'),
    minSeasoningMonths: 24,
    allowedMortgageLates: ['none', '1x30x12'],
  },
  geography: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '1'),
    ineligibleStates: ['DC', ...usTerritories],
    ineligibleCities: [{ state: 'MD', city: 'Baltimore' }],
  },
  dscr: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '19'),
    minDscr: 0.75,
    minDscrIfLoanBelow: { loanAmount: 125000, minDscr: 1.0 },
    shortTermRentalMinDscr: 1.15,
    firstTimeInvestorMinDscr: 1.0,
  },
  flags: {
    citation: cite(MCAN, 'Investor DSCR', 'FMC 4 Program Matrices', '19'),
    firstTimeHomebuyerEligible: false,
    firstTimeInvestorEligible: true,
    firstTimeInvestorMinFico: 700,
    firstTimeInvestorMinDscr: 1.0,
    shortTermRentalEligible: true,
    shortTermRentalMaxLtv: 75,
    shortTermRentalMinDscr: 1.15,
  },
});

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'sample-program-rules.json');
writeFileSync(outPath, `${JSON.stringify(rules, null, 2)}\n`);
console.log(`Wrote ${rules.programs.length} programs to ${outPath}`);
