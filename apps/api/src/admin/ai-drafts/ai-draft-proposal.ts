export type DraftKind = 'PROBLEM' | 'TESTCASES';

/** The request is stored as JSON text in ban_nhap_ai.yeu_cau (the table has no per-field columns). */
export interface DraftRequestMeta {
  kind: DraftKind;
  topicId: string | null;
  topic: string;
  jobPositionId: string | null;
  position: string;
  difficulty: string;
  constraints: string;
  request: string;
  /** Existing problem that TESTCASES drafts append to; null for PROBLEM drafts. */
  problemId: string | null;
}

export interface ProposedTestCase {
  visibility: 'SAMPLE' | 'HIDDEN';
  input: string;
  expectedOutput: string;
}

export interface DraftProposal {
  kind: DraftKind;
  title?: string;
  description?: string;
  constraints?: string;
  testCases: ProposedTestCase[];
}

export const MAX_PROPOSED_TEST_CASES = 50;
const MAX_FIELD = 100000;

export function parseMeta(raw: string): DraftRequestMeta | null {
  try {
    const value: unknown = JSON.parse(raw);

    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return null;
    }

    const record = value as Record<string, unknown>;
    const str = (key: string): string => {
      const field = record[key];

      return typeof field === 'string' ? field : '';
    };
    const orNull = (key: string): string | null => str(key) || null;

    if (record.kind !== 'PROBLEM' && record.kind !== 'TESTCASES') {
      return null;
    }

    return {
      kind: record.kind,
      topicId: orNull('topicId'),
      topic: str('topic'),
      jobPositionId: orNull('jobPositionId'),
      position: str('position'),
      difficulty: str('difficulty'),
      constraints: str('constraints'),
      request: str('request'),
      problemId: orNull('problemId'),
    };
  } catch {
    return null;
  }
}

function nonBlank(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

/**
 * Validate the AI output against the CONTENT prompt contract:
 * PROBLEM -> {title, description, constraints, testCases[]}, TESTCASES -> {testCases[]}.
 * Returns null when the shape is wrong; nothing is repaired or invented.
 */
export function parseProposal(kind: DraftKind, data: Record<string, unknown>): DraftProposal | null {
  const rawCases = data.testCases;

  if (!Array.isArray(rawCases) || rawCases.length === 0 || rawCases.length > MAX_PROPOSED_TEST_CASES) {
    return null;
  }

  const testCases: ProposedTestCase[] = [];

  for (const item of rawCases as unknown[]) {
    if (typeof item !== 'object' || item === null) {
      return null;
    }

    const record = item as Record<string, unknown>;

    if (
      (record.visibility !== 'SAMPLE' && record.visibility !== 'HIDDEN') ||
      !nonBlank(record.input, MAX_FIELD) ||
      !nonBlank(record.expectedOutput, MAX_FIELD)
    ) {
      return null;
    }

    testCases.push({ visibility: record.visibility, input: record.input, expectedOutput: record.expectedOutput });
  }

  if (kind === 'TESTCASES') {
    return { kind, testCases };
  }

  if (
    !nonBlank(data.title, 200) ||
    !nonBlank(data.description, MAX_FIELD) ||
    (data.constraints !== undefined && data.constraints !== null && typeof data.constraints !== 'string') ||
    !testCases.some((testCase) => testCase.visibility === 'SAMPLE')
  ) {
    return null;
  }

  return {
    kind,
    title: data.title.trim(),
    description: data.description,
    constraints: typeof data.constraints === 'string' ? data.constraints : '',
    testCases,
  };
}
