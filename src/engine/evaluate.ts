import {
  DOC_LABELS,
  EVENT_LABELS,
  LATE_LABELS,
  OCCUPANCY_LABELS,
  RESIDENCY_LABELS,
  PROPERTY_LABELS,
  PURPOSE_LABELS,
  formatMoney,
  formatPct,
  propertyGroupFor,
  rowMatchesPropertyGroup,
  unitCount,
} from './labels';
import type {
  Citation,
  CreditEventKind,
  EvaluationResult,
  LtvGridRow,
  Occupancy,
  ProgramResult,
  ProgramRules,
  PurposeLtv,
  ReserveRule,
  RuleFailure,
  RuleWarning,
  RulesFile,
  Scenario,
} from './types';

// Reserve rules are evaluated in file order; put tighter or overlay rules first.

function fail(rule: string, message: string, citation: Citation): RuleFailure {
  return { rule, message, citation };
}

function programCitation(program: ProgramRules, page: string, document?: string): Citation {
  return {
    investor: program.investor,
    program: program.name,
    document: document ?? program.source.document,
    page,
  };
}

function eventMonths(scenario: Scenario, kind: CreditEventKind): number | null {
  switch (kind) {
    case 'bankruptcy':
      return scenario.bankruptcyMonths;
    case 'foreclosure':
      return scenario.foreclosureMonths;
    case 'short_sale':
      return scenario.shortSaleMonths;
    case 'deed_in_lieu':
      return scenario.deedInLieuMonths;
  }
}

function normalize(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

function matchingGridRows(program: ProgramRules, scenario: Scenario): LtvGridRow[] {
  return program.ltvGrid.rows.filter((row) => {
    if (scenario.fico < row.minFico) return false;
    if (scenario.loanAmount > row.maxLoanAmount) return false;
    if (row.minLoanAmount != null && scenario.loanAmount < row.minLoanAmount) return false;
    if (!rowMatchesPropertyGroup(row.propertyGroup, scenario.propertyType)) return false;
    if (row.docTypes && !row.docTypes.includes(scenario.docType)) return false;
    if (row.minDscr != null) {
      if (scenario.dscr == null || scenario.dscr < row.minDscr) return false;
    }
    if (row.maxDscr != null) {
      if (scenario.dscr == null || scenario.dscr > row.maxDscr) return false;
    }
    return true;
  });
}

function selectGridRow(rows: LtvGridRow[]): LtvGridRow | null {
  if (rows.length === 0) return null;
  return [...rows].sort((a, b) => {
    const dscrA = a.minDscr ?? -1;
    const dscrB = b.minDscr ?? -1;
    if (dscrB !== dscrA) return dscrB - dscrA;
    if (b.minFico !== a.minFico) return b.minFico - a.minFico;
    if (a.maxLoanAmount !== b.maxLoanAmount) return a.maxLoanAmount - b.maxLoanAmount;
    const docsA = a.docTypes?.length ?? 99;
    const docsB = b.docTypes?.length ?? 99;
    return docsA - docsB;
  })[0];
}

function lookupMaxLtv(
  row: LtvGridRow,
  occupancy: Occupancy,
  purpose: Scenario['loanPurpose'],
): number | null | undefined {
  const byPurpose: PurposeLtv | undefined = row.maxLtv[occupancy];
  if (!byPurpose) return undefined;
  return byPurpose[purpose];
}

function reserveMatches(rule: ReserveRule, scenario: Scenario): boolean {
  const when = rule.when;
  if (!when) return true;
  if (when.maxLoanAmount != null && scenario.loanAmount > when.maxLoanAmount) return false;
  if (when.minLoanAmount != null && scenario.loanAmount < when.minLoanAmount) return false;
  if (when.maxLtv != null && scenario.ltv > when.maxLtv) return false;
  if (when.minLtv != null && scenario.ltv < when.minLtv) return false;
  if (when.minDscr != null && (scenario.dscr == null || scenario.dscr < when.minDscr)) return false;
  if (when.maxDscr != null && (scenario.dscr == null || scenario.dscr > when.maxDscr)) return false;
  if (when.occupancy && !when.occupancy.includes(scenario.occupancy)) return false;
  if (when.purposes && !when.purposes.includes(scenario.loanPurpose)) return false;
  if (when.docTypes && !when.docTypes.includes(scenario.docType)) return false;
  if (when.firstTimeInvestor != null && scenario.firstTimeInvestor !== when.firstTimeInvestor) {
    return false;
  }
  if (when.propertyGroups && !when.propertyGroups.includes(propertyGroupFor(scenario.propertyType))) {
    return false;
  }
  if (
    when.borrowerResidencies &&
    !when.borrowerResidencies.includes(scenario.borrowerResidency)
  ) {
    return false;
  }
  return true;
}

function requiredReserves(program: ProgramRules, scenario: Scenario): {
  months: number;
  citation: Citation;
} {
  if (
    program.reserves.zeroIfLtvAtOrBelow != null &&
    scenario.ltv <= program.reserves.zeroIfLtvAtOrBelow
  ) {
    return { months: 0, citation: program.reserves.citation };
  }

  const winner = program.reserves.rules.find((rule) => reserveMatches(rule, scenario));
  if (!winner) {
    return { months: 0, citation: program.reserves.citation };
  }
  return {
    months: winner.months,
    citation: winner.citation ?? program.reserves.citation,
  };
}

export function evaluateProgram(program: ProgramRules, scenario: Scenario): ProgramResult {
  const failures: RuleFailure[] = [];
  const warnings: RuleWarning[] = [];
  const gridCitation = program.ltvGrid.citation;

  if (scenario.lienPosition !== program.lienPosition) {
    failures.push(
      fail(
        'lien_position',
        `Program is a ${program.lienPosition === 2 ? 'closed-end second' : 'first-lien'} product; scenario lien position is ${scenario.lienPosition}`,
        programCitation(program, '1'),
      ),
    );
  }

  if (!program.occupancies.includes(scenario.occupancy)) {
    failures.push(
      fail(
        'occupancy',
        `${OCCUPANCY_LABELS[scenario.occupancy]} occupancy is not eligible; program allows ${program.occupancies.map((item) => OCCUPANCY_LABELS[item]).join(', ')}`,
        gridCitation,
      ),
    );
  }

  if (!program.purposes.includes(scenario.loanPurpose)) {
    failures.push(
      fail(
        'purpose',
        `${PURPOSE_LABELS[scenario.loanPurpose]} is not eligible on this program`,
        gridCitation,
      ),
    );
  }

  if (!program.docTypes.includes(scenario.docType)) {
    failures.push(
      fail(
        'doc_type',
        `${DOC_LABELS[scenario.docType]} is not an eligible doc type; program allows ${program.docTypes.map((item) => DOC_LABELS[item]).join(', ')}`,
        programCitation(program, program.dscr?.citation.page ?? program.dti?.citation.page ?? '1'),
      ),
    );
  }

  if (!program.propertyTypes.includes(scenario.propertyType)) {
    failures.push(
      fail(
        'property_type',
        `${PROPERTY_LABELS[scenario.propertyType]} is not an eligible property type`,
        program.propertyOverlays?.[0]?.citation ?? gridCitation,
      ),
    );
  }

  const units = unitCount(scenario.propertyType);
  if (scenario.occupancy === 'second_home' && units.max > 1) {
    const overlay = program.occupancyOverlays?.find((item) => item.occupancy === 'second_home');
    if (!overlay || overlay.maxUnits == null || units.max > overlay.maxUnits) {
      failures.push(
        fail(
          'second_home_units',
          `Second home is limited to 1-unit properties; scenario is ${PROPERTY_LABELS[scenario.propertyType]}`,
          overlay?.citation ?? gridCitation,
        ),
      );
    }
  }

  if (scenario.fico < program.minFico) {
    failures.push(
      fail(
        'min_fico',
        `Min FICO is ${program.minFico}; scenario is ${scenario.fico}`,
        gridCitation,
      ),
    );
  }

  const minLoan =
    program.minLoanAmountByPropertyType?.[scenario.propertyType] ?? program.minLoanAmount;
  if (scenario.loanAmount < minLoan) {
    failures.push(
      fail(
        'min_loan_amount',
        `Min loan amount for ${PROPERTY_LABELS[scenario.propertyType]} is ${formatMoney(minLoan)}; scenario is ${formatMoney(scenario.loanAmount)}`,
        gridCitation,
      ),
    );
  }

  const maxLoan =
    program.maxLoanAmountByPropertyType?.[scenario.propertyType] ?? program.maxLoanAmount;
  if (scenario.loanAmount > maxLoan) {
    failures.push(
      fail(
        'max_loan_amount',
        `Max loan amount for ${PROPERTY_LABELS[scenario.propertyType]} is ${formatMoney(maxLoan)}; scenario is ${formatMoney(scenario.loanAmount)}`,
        gridCitation,
      ),
    );
  }

  if (program.dti && scenario.docType !== 'dscr' && scenario.docType !== 'dscr_no_ratio') {
    if (scenario.dti == null) {
      failures.push(
        fail('dti_required', 'DTI is required for this income-qualified program', program.dti.citation),
      );
    } else {
      let maxDti = program.dti.maxDti;
      if (
        program.dti.maxDtiIfLtvAbove &&
        scenario.ltv > program.dti.maxDtiIfLtvAbove.ltv
      ) {
        maxDti = program.dti.maxDtiIfLtvAbove.maxDti;
      }
      if (
        scenario.firstTimeHomebuyer &&
        program.dti.firstTimeHomebuyerMaxDti != null
      ) {
        maxDti = Math.min(maxDti, program.dti.firstTimeHomebuyerMaxDti);
      }
      if (scenario.dti > maxDti) {
        const reason =
          scenario.firstTimeHomebuyer &&
          program.dti.firstTimeHomebuyerMaxDti != null &&
          maxDti === program.dti.firstTimeHomebuyerMaxDti
            ? `Max DTI for a first-time homebuyer is ${formatPct(maxDti)}; scenario is ${formatPct(scenario.dti)}`
            : program.dti.maxDtiIfLtvAbove &&
                scenario.ltv > program.dti.maxDtiIfLtvAbove.ltv
              ? `Max DTI when LTV is above ${formatPct(program.dti.maxDtiIfLtvAbove.ltv)} is ${formatPct(maxDti)}; scenario is ${formatPct(scenario.dti)}`
              : `Max DTI is ${formatPct(maxDti)}; scenario is ${formatPct(scenario.dti)}`;
        failures.push(fail('max_dti', reason, program.dti.citation));
      }
    }
  }

  if (
    program.dscr &&
    !program.dscr.noRatio &&
    (program.category === 'dscr' || scenario.docType === 'dscr' || scenario.docType === 'dscr_no_ratio')
  ) {
    if (scenario.dscr == null) {
      failures.push(
        fail('dscr_required', 'DSCR is required for this investor program', program.dscr.citation),
      );
    } else {
      let minDscr = program.dscr.minDscr;
      if (
        program.dscr.minDscrIfLoanBelow &&
        scenario.loanAmount < program.dscr.minDscrIfLoanBelow.loanAmount
      ) {
        minDscr = Math.max(minDscr, program.dscr.minDscrIfLoanBelow.minDscr);
      }
      if (scenario.shortTermRental && program.dscr.shortTermRentalMinDscr != null) {
        minDscr = Math.max(minDscr, program.dscr.shortTermRentalMinDscr);
      }
      if (scenario.firstTimeInvestor && program.dscr.firstTimeInvestorMinDscr != null) {
        minDscr = Math.max(minDscr, program.dscr.firstTimeInvestorMinDscr);
      }
      if (scenario.dscr < minDscr) {
        failures.push(
          fail(
            'min_dscr',
            `Min DSCR is ${minDscr.toFixed(2)}; scenario is ${scenario.dscr.toFixed(2)}`,
            program.dscr.citation,
          ),
        );
      }
    }
  }

  const events: CreditEventKind[] = [
    'bankruptcy',
    'foreclosure',
    'short_sale',
    'deed_in_lieu',
  ];
  for (const kind of events) {
    const months = eventMonths(scenario, kind);
    if (months != null && months < program.credit.minSeasoningMonths) {
      failures.push(
        fail(
          'credit_event_seasoning',
          `${EVENT_LABELS[kind]} seasoning is ${months} months; program requires ${program.credit.minSeasoningMonths} months`,
          program.credit.citation,
        ),
      );
    }
  }

  if (!program.credit.allowedMortgageLates.includes(scenario.mortgageLates)) {
    failures.push(
      fail(
        'mortgage_lates',
        `Mortgage history ${LATE_LABELS[scenario.mortgageLates]} is not allowed; program allows ${program.credit.allowedMortgageLates.map((item) => LATE_LABELS[item]).join(', ')}`,
        program.credit.citation,
      ),
    );
  }

  const reserves = requiredReserves(program, scenario);
  if (scenario.reservesMonths < reserves.months) {
    failures.push(
      fail(
        'reserves',
        `Min reserves are ${reserves.months} months; scenario has ${scenario.reservesMonths} months`,
        reserves.citation,
      ),
    );
  }

  const state = scenario.state.trim().toUpperCase();
  if (program.geography.ineligibleStates?.includes(state)) {
    failures.push(
      fail(
        'state',
        `${state} is not an eligible state on this program`,
        program.geography.citation,
      ),
    );
  }

  const city = normalize(scenario.city);
  for (const locality of program.geography.ineligibleCities ?? []) {
    if (locality.state !== state) continue;
    if (locality.occupancies && !locality.occupancies.includes(scenario.occupancy)) continue;
    if (city && city === normalize(locality.city)) {
      failures.push(
        fail(
          'locality',
          `${locality.city}, ${locality.state} is not eligible${locality.occupancies ? ` for ${locality.occupancies.map((item) => OCCUPANCY_LABELS[item]).join(', ')}` : ''}`,
          program.geography.citation,
        ),
      );
    } else if (!city) {
      warnings.push({
        rule: 'locality',
        message: `${locality.city}, ${locality.state} is ineligible on this program. Enter a city to confirm.`,
        citation: program.geography.citation,
      });
    }
  }

  for (const warning of program.geography.warnings ?? []) {
    if (warning.state !== state) continue;
    if (warning.city && city && city !== normalize(warning.city)) continue;
    warnings.push({
      rule: 'geography',
      message: warning.message,
      citation: program.geography.citation,
    });
  }

  if (program.flags) {
    if (scenario.firstTimeHomebuyer && program.flags.firstTimeHomebuyerEligible === false) {
      failures.push(
        fail(
          'first_time_homebuyer',
          'First-time homebuyers are not eligible on this program',
          program.flags.citation,
        ),
      );
    }
    if (scenario.firstTimeInvestor && program.flags.firstTimeInvestorEligible === false) {
      failures.push(
        fail(
          'first_time_investor',
          'First-time investors are not eligible on this program',
          program.flags.citation,
        ),
      );
    }
    if (
      scenario.firstTimeInvestor &&
      program.flags.firstTimeInvestorMinFico != null &&
      scenario.fico < program.flags.firstTimeInvestorMinFico
    ) {
      failures.push(
        fail(
          'first_time_investor_fico',
          `First-time investor min FICO is ${program.flags.firstTimeInvestorMinFico}; scenario is ${scenario.fico}`,
          program.flags.citation,
        ),
      );
    }
    if (scenario.shortTermRental && program.flags.shortTermRentalEligible === false) {
      failures.push(
        fail(
          'short_term_rental',
          'Short-term rentals are not eligible on this program',
          program.flags.citation,
        ),
      );
    }
    if (
      scenario.shortTermRental &&
      program.flags.shortTermRentalMinFico != null &&
      scenario.fico < program.flags.shortTermRentalMinFico
    ) {
      failures.push(
        fail(
          'short_term_rental_fico',
          `Short-term rental min FICO is ${program.flags.shortTermRentalMinFico}; scenario is ${scenario.fico}`,
          program.flags.citation,
        ),
      );
    }
    if (
      scenario.shortTermRental &&
      program.flags.shortTermRentalMaxUnits != null &&
      units.max > program.flags.shortTermRentalMaxUnits
    ) {
      failures.push(
        fail(
          'short_term_rental_units',
          `Short-term rentals are limited to ${program.flags.shortTermRentalMaxUnits}-unit properties; scenario is ${PROPERTY_LABELS[scenario.propertyType]}`,
          program.flags.citation,
        ),
      );
    }
  }

  const borrowerOverlay = program.borrowerOverlays?.find(
    (overlay) => overlay.residency === scenario.borrowerResidency,
  );
  if (borrowerOverlay) {
    if (borrowerOverlay.minFico != null && scenario.fico < borrowerOverlay.minFico) {
      failures.push(
        fail(
          'borrower_fico',
          `${RESIDENCY_LABELS[scenario.borrowerResidency]} min FICO is ${borrowerOverlay.minFico}; scenario is ${scenario.fico}`,
          borrowerOverlay.citation,
        ),
      );
    }
    if (
      borrowerOverlay.minDscr != null &&
      (scenario.dscr == null || scenario.dscr < borrowerOverlay.minDscr)
    ) {
      failures.push(
        fail(
          'borrower_dscr',
          `${RESIDENCY_LABELS[scenario.borrowerResidency]} min DSCR is ${borrowerOverlay.minDscr.toFixed(2)}; scenario is ${scenario.dscr == null ? 'missing' : scenario.dscr.toFixed(2)}`,
          borrowerOverlay.citation,
        ),
      );
    }
    if (
      borrowerOverlay.propertyGroups &&
      !borrowerOverlay.propertyGroups.includes(propertyGroupFor(scenario.propertyType))
    ) {
      failures.push(
        fail(
          'borrower_property',
          `${RESIDENCY_LABELS[scenario.borrowerResidency]} is limited to ${borrowerOverlay.propertyGroups.join(', ')} properties; scenario is ${PROPERTY_LABELS[scenario.propertyType]}`,
          borrowerOverlay.citation,
        ),
      );
    }
    if (
      borrowerOverlay.minReservesMonths != null &&
      scenario.reservesMonths < borrowerOverlay.minReservesMonths
    ) {
      failures.push(
        fail(
          'borrower_reserves',
          `${RESIDENCY_LABELS[scenario.borrowerResidency]} min reserves are ${borrowerOverlay.minReservesMonths} months; scenario has ${scenario.reservesMonths} months`,
          borrowerOverlay.citation,
        ),
      );
    }
  }

  for (const overlay of program.docTypeOverlays ?? []) {
    if (overlay.docType !== scenario.docType) continue;
    if (overlay.occupancies && !overlay.occupancies.includes(scenario.occupancy)) {
      failures.push(
        fail(
          'doc_type_occupancy',
          `${DOC_LABELS[scenario.docType]} is limited to ${overlay.occupancies.map((item) => OCCUPANCY_LABELS[item]).join(', ')}; scenario is ${OCCUPANCY_LABELS[scenario.occupancy]}`,
          overlay.citation,
        ),
      );
    }
    if (overlay.purposes && !overlay.purposes.includes(scenario.loanPurpose)) {
      failures.push(
        fail(
          'doc_type_purpose',
          `${DOC_LABELS[scenario.docType]} is not eligible for ${PURPOSE_LABELS[scenario.loanPurpose]}`,
          overlay.citation,
        ),
      );
    }
    if (overlay.minFico != null && scenario.fico < overlay.minFico) {
      failures.push(
        fail(
          'doc_type_fico',
          `${DOC_LABELS[scenario.docType]} min FICO is ${overlay.minFico}; scenario is ${scenario.fico}`,
          overlay.citation,
        ),
      );
    }
    if (overlay.maxLoanAmount != null && scenario.loanAmount > overlay.maxLoanAmount) {
      failures.push(
        fail(
          'doc_type_loan_amount',
          `${DOC_LABELS[scenario.docType]} max loan amount is ${formatMoney(overlay.maxLoanAmount)}; scenario is ${formatMoney(scenario.loanAmount)}`,
          overlay.citation,
        ),
      );
    }
  }

  if (
    program.subordinateFinancingAllowed === false &&
    scenario.cltv > scenario.ltv + 0.001
  ) {
    failures.push(
      fail(
        'subordinate_financing',
        `Subordinate financing is not permitted; CLTV ${formatPct(scenario.cltv)} is above LTV ${formatPct(scenario.ltv)}`,
        programCitation(program, program.source.companion ? 'see companion guide' : '1'),
      ),
    );
  }

  const gridRows = matchingGridRows(program, scenario);
  const row = selectGridRow(gridRows);
  if (!row) {
    failures.push(
      fail(
        'ltv_grid',
        `No LTV grid row matches FICO ${scenario.fico}, loan amount ${formatMoney(scenario.loanAmount)}${scenario.dscr != null ? `, DSCR ${scenario.dscr.toFixed(2)}` : ''} for this program`,
        gridCitation,
      ),
    );
  } else {
    const gridMax = lookupMaxLtv(row, scenario.occupancy, scenario.loanPurpose);
    if (gridMax == null) {
      failures.push(
        fail(
          'ltv_grid',
          `Max LTV for ${PURPOSE_LABELS[scenario.loanPurpose]} ${OCCUPANCY_LABELS[scenario.occupancy]} at ${scenario.fico} FICO is n/a; scenario is ${formatPct(scenario.ltv)}`,
          gridCitation,
        ),
      );
    } else {
      let maxLtv = gridMax;
      const reductions: string[] = [];

      for (const overlay of program.occupancyOverlays ?? []) {
        if (overlay.occupancy !== scenario.occupancy) continue;
        if (overlay.maxLtv != null && maxLtv > overlay.maxLtv) {
          maxLtv = overlay.maxLtv;
          reductions.push(
            `${OCCUPANCY_LABELS[overlay.occupancy]} occupancy cap ${formatPct(overlay.maxLtv)}`,
          );
        }
        if (
          overlay.minFicoIfLtvAbove &&
          scenario.ltv > overlay.minFicoIfLtvAbove.ltv &&
          scenario.fico < overlay.minFicoIfLtvAbove.minFico
        ) {
          failures.push(
            fail(
              'occupancy_fico',
              `${OCCUPANCY_LABELS[overlay.occupancy]} LTV above ${formatPct(overlay.minFicoIfLtvAbove.ltv)} requires min FICO ${overlay.minFicoIfLtvAbove.minFico}; scenario is ${scenario.fico}`,
              overlay.citation,
            ),
          );
        }
      }

      for (const overlay of program.propertyOverlays ?? []) {
        if (overlay.propertyType !== scenario.propertyType) continue;
        if (overlay.maxLoanAmount != null && scenario.loanAmount > overlay.maxLoanAmount) {
          failures.push(
            fail(
              'property_loan_amount',
              `${PROPERTY_LABELS[scenario.propertyType]} max loan amount is ${formatMoney(overlay.maxLoanAmount)}; scenario is ${formatMoney(scenario.loanAmount)}`,
              overlay.citation,
            ),
          );
        }
        if (overlay.ltvReductionPct) {
          maxLtv -= overlay.ltvReductionPct;
          reductions.push(
            `${PROPERTY_LABELS[overlay.propertyType]} ${overlay.ltvReductionPct}% LTV reduction`,
          );
        }
        if (overlay.maxLtv != null && maxLtv > overlay.maxLtv) {
          maxLtv = overlay.maxLtv;
          reductions.push(
            `${PROPERTY_LABELS[overlay.propertyType]} max LTV ${formatPct(overlay.maxLtv)}`,
          );
        }
      }

      for (const overlay of program.docTypeOverlays ?? []) {
        if (overlay.docType !== scenario.docType) continue;
        if (overlay.maxLtv != null && maxLtv > overlay.maxLtv) {
          maxLtv = overlay.maxLtv;
          reductions.push(
            `${DOC_LABELS[overlay.docType]} max LTV ${formatPct(overlay.maxLtv)}`,
          );
        }
      }

      for (const overlay of program.stateOverlays ?? []) {
        if (!overlay.states.includes(state)) continue;
        if (overlay.maxLoanAmount != null && scenario.loanAmount > overlay.maxLoanAmount) {
          failures.push(
            fail(
              'state_loan_amount',
              `${state} max loan amount is ${formatMoney(overlay.maxLoanAmount)}; scenario is ${formatMoney(scenario.loanAmount)}`,
              overlay.citation,
            ),
          );
        }
        const stateCap =
          scenario.loanPurpose === 'purchase'
            ? overlay.maxLtvPurchase
            : overlay.maxLtvRefinance;
        if (stateCap != null && maxLtv > stateCap) {
          maxLtv = stateCap;
          reductions.push(`${state} overlay max LTV ${formatPct(stateCap)}`);
        }
      }

      if (borrowerOverlay) {
        const residencyCap =
          scenario.loanPurpose === 'cash_out_refi'
            ? borrowerOverlay.maxLtvCashOut
            : scenario.loanPurpose === 'purchase'
              ? borrowerOverlay.maxLtvPurchase
              : borrowerOverlay.maxLtvRefinance;
        if (residencyCap != null && maxLtv > residencyCap) {
          maxLtv = residencyCap;
          reductions.push(
            `${RESIDENCY_LABELS[scenario.borrowerResidency]} cap ${formatPct(residencyCap)}`,
          );
        }
      }

      if (scenario.shortTermRental && program.flags) {
        if (program.flags.shortTermRentalLtvReductionPct) {
          maxLtv -= program.flags.shortTermRentalLtvReductionPct;
          reductions.push(
            `short-term rental ${program.flags.shortTermRentalLtvReductionPct}% LTV reduction`,
          );
        }
        const strCap =
          scenario.loanPurpose === 'purchase'
            ? (program.flags.shortTermRentalMaxLtvPurchase ?? program.flags.shortTermRentalMaxLtv)
            : (program.flags.shortTermRentalMaxLtvRefinance ?? program.flags.shortTermRentalMaxLtv);
        if (strCap != null && maxLtv > strCap) {
          maxLtv = strCap;
          reductions.push(`short-term rental max LTV ${formatPct(strCap)}`);
        }
      }

      maxLtv = Math.round(maxLtv * 100) / 100;
      const ratioLabel = program.lienPosition === 2 ? 'CLTV' : 'LTV';
      const scenarioRatio = program.lienPosition === 2 ? scenario.cltv : scenario.ltv;
      if (scenarioRatio > maxLtv) {
        const overlayNote = reductions.length > 0 ? ` after ${reductions.join('; ')}` : '';
        failures.push(
          fail(
            'max_ltv',
            `Max ${ratioLabel} for ${PURPOSE_LABELS[scenario.loanPurpose]} ${OCCUPANCY_LABELS[scenario.occupancy]} at ${scenario.fico} FICO is ${formatPct(maxLtv)}${overlayNote}; scenario is ${formatPct(scenarioRatio)}`,
            gridCitation,
          ),
        );
      }
      if (program.lienPosition === 1 && scenario.cltv > maxLtv) {
        failures.push(
          fail(
            'max_cltv',
            `Max CLTV for ${PURPOSE_LABELS[scenario.loanPurpose]} ${OCCUPANCY_LABELS[scenario.occupancy]} at ${scenario.fico} FICO is ${formatPct(maxLtv)}; scenario is ${formatPct(scenario.cltv)}`,
            gridCitation,
          ),
        );
      }
    }
  }

  return {
    programId: program.id,
    investor: program.investor,
    programName: program.name,
    category: program.category,
    status: failures.length === 0 ? 'eligible' : 'not_eligible',
    failures,
    warnings,
    source: program.source,
  };
}

export function evaluateScenario(scenario: Scenario, rules: RulesFile): EvaluationResult {
  return {
    sample: true,
    disclaimer: rules.meta.disclaimer,
    notes: rules.notes,
    results: rules.programs.map((program) => evaluateProgram(program, scenario)),
  };
}
