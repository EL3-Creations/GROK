export type LoanPurpose = 'purchase' | 'rate_term_refi' | 'cash_out_refi';
export type Occupancy = 'primary' | 'second_home' | 'investment';
export type PropertyType =
  | 'sfr'
  | 'pud'
  | 'condo_warrantable'
  | 'condo_nonwarrantable'
  | 'condotel'
  | 'two_unit'
  | 'three_four_unit'
  | 'five_eight_unit'
  | 'manufactured'
  | 'coop';
export type DocType =
  | 'full_doc'
  | 'bank_statement'
  | 'pnl'
  | 'asset_depletion'
  | 'asset_utilization'
  | 'wvoe'
  | 'form_1099'
  | 'dscr'
  | 'dscr_no_ratio';
export type MortgageLates =
  | 'none'
  | '1x30x12'
  | '2x30x12'
  | '1x60x12'
  | '1x90x12'
  | 'worse';
export type CreditEventKind =
  | 'bankruptcy'
  | 'foreclosure'
  | 'short_sale'
  | 'deed_in_lieu';
export type ProgramCategory = 'income' | 'dscr' | 'closed_end_second';
export type LienPosition = 1 | 2;
export type PropertyGroup = '1_unit' | '1_4' | '2_4' | '5_8';
export type BorrowerResidency =
  | 'us_citizen'
  | 'permanent_resident'
  | 'non_permanent_resident'
  | 'foreign_national';

export interface Citation {
  investor: string;
  program: string;
  document: string;
  page: string;
}

export interface Scenario {
  loanPurpose: LoanPurpose;
  occupancy: Occupancy;
  propertyType: PropertyType;
  state: string;
  city?: string;
  loanAmount: number;
  fico: number;
  ltv: number;
  cltv: number;
  dti: number | null;
  dscr: number | null;
  docType: DocType;
  reservesMonths: number;
  bankruptcyMonths: number | null;
  foreclosureMonths: number | null;
  shortSaleMonths: number | null;
  deedInLieuMonths: number | null;
  mortgageLates: MortgageLates;
  firstTimeHomebuyer: boolean;
  firstTimeInvestor: boolean;
  shortTermRental: boolean;
  lienPosition: LienPosition;
  borrowerResidency: BorrowerResidency;
}

export interface PurposeLtv {
  purchase: number | null;
  rate_term_refi: number | null;
  cash_out_refi: number | null;
}

export interface LtvGridRow {
  minFico: number;
  maxLoanAmount: number;
  minLoanAmount?: number;
  minDscr?: number;
  maxDscr?: number;
  propertyGroup?: PropertyGroup;
  docTypes?: DocType[];
  maxLtv: Partial<Record<Occupancy, PurposeLtv>>;
}

export interface LtvGrid {
  citation: Citation;
  rows: LtvGridRow[];
}

export interface ReserveWhen {
  maxLoanAmount?: number;
  minLoanAmount?: number;
  maxLtv?: number;
  minLtv?: number;
  minDscr?: number;
  maxDscr?: number;
  occupancy?: Occupancy[];
  purposes?: LoanPurpose[];
  docTypes?: DocType[];
  firstTimeInvestor?: boolean;
  propertyGroups?: Array<'1_unit' | '2_4' | '5_8'>;
  borrowerResidencies?: BorrowerResidency[];
}

export interface ReserveRule {
  months: number;
  when?: ReserveWhen;
  citation?: Citation;
}

export interface ReservesPolicy {
  citation: Citation;
  rules: ReserveRule[];
  zeroIfLtvAtOrBelow?: number;
}

export interface PropertyOverlay {
  propertyType: PropertyType;
  ltvReductionPct?: number;
  maxLtv?: number;
  maxLoanAmount?: number;
  citation: Citation;
}

export interface DocTypeOverlay {
  docType: DocType;
  minFico?: number;
  maxLtv?: number;
  maxLoanAmount?: number;
  occupancies?: Occupancy[];
  purposes?: LoanPurpose[];
  citation: Citation;
}

export interface OccupancyOverlay {
  occupancy: Occupancy;
  maxLtv?: number;
  minFicoIfLtvAbove?: { ltv: number; minFico: number };
  maxUnits?: number;
  citation: Citation;
}

export interface StateOverlay {
  states: string[];
  maxLtvPurchase?: number;
  maxLtvRefinance?: number;
  maxLoanAmount?: number;
  citation: Citation;
}

export interface GeographyRule {
  citation: Citation;
  ineligibleStates?: string[];
  ineligibleCities?: { state: string; city: string; occupancies?: Occupancy[] }[];
  warnings?: { state: string; city?: string; message: string }[];
}

export interface CreditPolicy {
  citation: Citation;
  minSeasoningMonths: number;
  allowedMortgageLates: MortgageLates[];
}

export interface DtiPolicy {
  citation: Citation;
  maxDti: number;
  maxDtiIfLtvAbove?: { ltv: number; maxDti: number };
  firstTimeHomebuyerMaxDti?: number;
}

export interface DscrPolicy {
  citation: Citation;
  minDscr: number;
  noRatio?: boolean;
  minDscrIfLoanBelow?: { loanAmount: number; minDscr: number };
  shortTermRentalMinDscr?: number;
  firstTimeInvestorMinDscr?: number;
}

export interface FlagPolicy {
  citation: Citation;
  firstTimeHomebuyerEligible?: boolean;
  firstTimeInvestorEligible?: boolean;
  firstTimeInvestorMinFico?: number;
  firstTimeInvestorMinDscr?: number;
  shortTermRentalEligible?: boolean;
  shortTermRentalMaxLtv?: number;
  shortTermRentalMaxLtvPurchase?: number;
  shortTermRentalMaxLtvRefinance?: number;
  shortTermRentalLtvReductionPct?: number;
  shortTermRentalMinFico?: number;
  shortTermRentalMinDscr?: number;
  shortTermRentalMaxUnits?: number;
}

export interface BorrowerOverlay {
  residency: BorrowerResidency;
  minFico?: number;
  minDscr?: number;
  minReservesMonths?: number;
  maxLtvPurchase?: number;
  maxLtvRefinance?: number;
  maxLtvCashOut?: number;
  propertyGroups?: Array<'1_unit' | '2_4' | '5_8'>;
  citation: Citation;
}

export interface ProgramRules {
  id: string;
  investor: string;
  name: string;
  category: ProgramCategory;
  lienPosition: LienPosition;
  source: {
    document: string;
    effective: string;
    companion?: string;
  };
  occupancies: Occupancy[];
  purposes: LoanPurpose[];
  docTypes: DocType[];
  propertyTypes: PropertyType[];
  minFico: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  minLoanAmountByPropertyType?: Partial<Record<PropertyType, number>>;
  maxLoanAmountByPropertyType?: Partial<Record<PropertyType, number>>;
  ltvGrid: LtvGrid;
  reserves: ReservesPolicy;
  credit: CreditPolicy;
  geography: GeographyRule;
  dti?: DtiPolicy;
  dscr?: DscrPolicy;
  propertyOverlays?: PropertyOverlay[];
  docTypeOverlays?: DocTypeOverlay[];
  occupancyOverlays?: OccupancyOverlay[];
  stateOverlays?: StateOverlay[];
  flags?: FlagPolicy;
  borrowerOverlays?: BorrowerOverlay[];
  subordinateFinancingAllowed?: boolean;
}

export interface LibraryNote {
  id: string;
  severity: 'info' | 'warning';
  text: string;
}

export interface RulesFile {
  meta: {
    sample: true;
    disclaimer: string;
    schemaVersion: string;
    generated: string;
    title: string;
  };
  notes: LibraryNote[];
  programs: ProgramRules[];
}

export interface RuleFailure {
  rule: string;
  message: string;
  citation: Citation;
}

export interface RuleWarning {
  rule: string;
  message: string;
  citation?: Citation;
}

export interface ProgramResult {
  programId: string;
  investor: string;
  programName: string;
  category: ProgramCategory;
  status: 'eligible' | 'not_eligible';
  failures: RuleFailure[];
  warnings: RuleWarning[];
  source: ProgramRules['source'];
}

export interface EvaluationResult {
  sample: true;
  disclaimer: string;
  notes: LibraryNote[];
  results: ProgramResult[];
}
