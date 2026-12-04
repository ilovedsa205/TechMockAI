/** What the server itself measured about a session; null means there was nothing to measure. */
export interface ScoreEvidence {
  /** Final Test Case pass ratio over the coding questions (0 when a coding question was left unsolved). */
  testRatio: number | null;
  /** Share of key points covered across the discussion questions that have a reference. */
  coverageRatio: number | null;
}

/** How far above the measured ratio a judgement-based criterion may still score. */
const SLACK = 0.2;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Keep a model's score for a criterion consistent with what was measured. Returns the fraction of the criterion's maximum.
 * Applies to the default rubric codes; criteria with other codes are left to the model.
 */
export function evidenceFraction(code: string, fraction: number, evidence: ScoreEvidence): number {
  const { testRatio, coverageRatio } = evidence;

  switch (code) {
    case 'CORRECTNESS':
      return testRatio ?? fraction;
    case 'EFFICIENCY':
    case 'CODE_QUALITY':
      return testRatio === null ? fraction : Math.min(fraction, testRatio);
    case 'COMMUNICATION':
      return coverageRatio === null ? fraction : Math.min(fraction, Math.min(1, coverageRatio + SLACK));
    case 'PROBLEM_SOLVING': {
      const known = [testRatio, coverageRatio].filter((value): value is number => value !== null);

      return known.length ? Math.min(fraction, Math.min(1, mean(known) + SLACK)) : fraction;
    }
    default:
      return fraction;
  }
}
