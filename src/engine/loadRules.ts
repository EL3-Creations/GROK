import type { ProgramRules, RulesFile } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(obj: Record<string, unknown>, key: string, path: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${path}.${key} must be a non-empty string`);
  }
  return value;
}

function requireNumber(obj: Record<string, unknown>, key: string, path: string): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${path}.${key} must be a finite number`);
  }
  return value;
}

function requireArray(obj: Record<string, unknown>, key: string, path: string): unknown[] {
  const value = obj[key];
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${path}.${key} must be a non-empty array`);
  }
  return value;
}

function validateCitation(value: unknown, path: string): void {
  if (!isRecord(value)) {
    throw new Error(`${path} must be a citation object`);
  }
  requireString(value, 'investor', path);
  requireString(value, 'program', path);
  requireString(value, 'document', path);
  requireString(value, 'page', path);
}

function validateProgram(value: unknown, index: number): asserts value is ProgramRules {
  const path = `programs[${index}]`;
  if (!isRecord(value)) {
    throw new Error(`${path} must be an object`);
  }
  requireString(value, 'id', path);
  requireString(value, 'investor', path);
  requireString(value, 'name', path);
  requireString(value, 'category', path);
  requireNumber(value, 'lienPosition', path);
  requireNumber(value, 'minFico', path);
  requireNumber(value, 'minLoanAmount', path);
  requireNumber(value, 'maxLoanAmount', path);
  requireArray(value, 'occupancies', path);
  requireArray(value, 'purposes', path);
  requireArray(value, 'docTypes', path);
  requireArray(value, 'propertyTypes', path);

  if (!isRecord(value.source)) {
    throw new Error(`${path}.source must be an object`);
  }
  requireString(value.source, 'document', `${path}.source`);
  requireString(value.source, 'effective', `${path}.source`);

  if (!isRecord(value.ltvGrid)) {
    throw new Error(`${path}.ltvGrid must be an object`);
  }
  validateCitation(value.ltvGrid.citation, `${path}.ltvGrid.citation`);
  const rows = requireArray(value.ltvGrid, 'rows', `${path}.ltvGrid`);
  rows.forEach((row, rowIndex) => {
    if (!isRecord(row)) {
      throw new Error(`${path}.ltvGrid.rows[${rowIndex}] must be an object`);
    }
    requireNumber(row, 'minFico', `${path}.ltvGrid.rows[${rowIndex}]`);
    requireNumber(row, 'maxLoanAmount', `${path}.ltvGrid.rows[${rowIndex}]`);
    if (!isRecord(row.maxLtv)) {
      throw new Error(`${path}.ltvGrid.rows[${rowIndex}].maxLtv must be an object`);
    }
  });

  if (!isRecord(value.reserves)) {
    throw new Error(`${path}.reserves must be an object`);
  }
  validateCitation(value.reserves.citation, `${path}.reserves.citation`);
  requireArray(value.reserves, 'rules', `${path}.reserves`);

  if (!isRecord(value.credit)) {
    throw new Error(`${path}.credit must be an object`);
  }
  validateCitation(value.credit.citation, `${path}.credit.citation`);
  requireNumber(value.credit, 'minSeasoningMonths', `${path}.credit`);
  requireArray(value.credit, 'allowedMortgageLates', `${path}.credit`);

  if (!isRecord(value.geography)) {
    throw new Error(`${path}.geography must be an object`);
  }
  validateCitation(value.geography.citation, `${path}.geography.citation`);
}

export function parseRulesFile(raw: unknown): RulesFile {
  if (!isRecord(raw)) {
    throw new Error('Rules file must be a JSON object');
  }
  if (!isRecord(raw.meta)) {
    throw new Error('Rules file meta is required');
  }
  if (raw.meta.sample !== true) {
    throw new Error('Rules file must set meta.sample to true until real matrices are loaded in a private repo');
  }
  requireString(raw.meta, 'disclaimer', 'meta');
  requireString(raw.meta, 'schemaVersion', 'meta');
  requireString(raw.meta, 'generated', 'meta');
  requireString(raw.meta, 'title', 'meta');

  if (!Array.isArray(raw.notes)) {
    throw new Error('notes must be an array');
  }
  if (!Array.isArray(raw.programs) || raw.programs.length === 0) {
    throw new Error('programs must be a non-empty array');
  }
  raw.programs.forEach((program, index) => validateProgram(program, index));
  return raw as unknown as RulesFile;
}
