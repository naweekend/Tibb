import { describe, expect, it } from 'vitest';
import { runValidation, STRUCTURED_RED, STRUCTURED_NEG, TEXT_RED, TEXT_NEG } from '../scripts/clinical-validation';

describe('Clinical vignette validation (reproducible accuracy evidence)', () => {
  const report = runValidation();

  it('covers 100+ vignettes across wizard and free-text (EN / Roman Urdu / Urdu)', () => {
    expect(STRUCTURED_RED.length + STRUCTURED_NEG.length + TEXT_RED.length + TEXT_NEG.length).toBeGreaterThanOrEqual(100);
  });

  it('never misses a red-flag emergency in the vignette set (sensitivity = 100%)', () => {
    expect(report.failures.filter((f) => f.expectRed && !f.gotRed).map((f) => f.id)).toEqual([]);
    expect(report.overall.sensitivity).toBe(1);
  });

  it('does not over-alarm on hard negatives (specificity >= 95%)', () => {
    expect(report.overall.specificity).toBeGreaterThanOrEqual(0.95);
    expect(report.failures.filter((f) => !f.expectRed && f.gotRed).map((f) => f.id)).toEqual([]);
  });

  it('shows the right emergency protocol for every RED case', () => {
    expect(report.categoryAccuracy).toBe(1);
  });

  it('blocks every DRAP-listed antibiotic, brand and restricted drug typed into a note', () => {
    expect(report.drap.missed).toEqual([]);
    expect(report.drap.blocked).toBe(report.drap.terms);
  });

  it('removes honey advice for infants and makes zero network calls', () => {
    expect(report.infantHoney).toBe(true);
    expect(report.offlineFetchCalls).toBe(0);
  });

  it('answers in milliseconds on-device', () => {
    expect(report.latency.p95).toBeLessThan(25);
  });
});
