/**
 * Rubric weights are percentages with up to 3 decimals on the wire, stored as a fraction DECIMAL(6,5).
 * All arithmetic uses integers in units of 0.001 percent (100% = 100000), never floats, so a total
 * of 33.333 + 33.333 + 33.334 is exactly 100.
 */
export const FULL_WEIGHT = 100000;

export interface ParsedCriterion {
  code: string;
  name: string;
  description: string;
  /** Weight in units of 0.001 percent. */
  scaledWeight: number;
  /** Fraction as stored in DECIMAL(6,5), e.g. "0.33333". */
  weightFraction: string;
  maxScore: string;
  sequence: number;
}

/** "33.333" -> 33333. Null when not a number in (0, 100] with at most 3 decimals. */
export function percentToScaled(raw: unknown): number | null {
  const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  const match = /^(\d{1,3})(?:\.(\d{1,3}))?$/.exec(text);

  if (!match) {
    return null;
  }

  const scaled = Number(match[1]) * 1000 + Number((match[2] ?? '').padEnd(3, '0'));

  return scaled > 0 && scaled <= FULL_WEIGHT ? scaled : null;
}

/** 33333 -> "0.33333" (exact, no float). */
export function scaledToFraction(scaled: number): string {
  return `${Math.trunc(scaled / FULL_WEIGHT)}.${String(scaled % FULL_WEIGHT).padStart(5, '0')}`;
}

/** 33333 -> "33.333", 100000 -> "100". */
export function formatScaled(scaled: number): string {
  const whole = Math.trunc(scaled / 1000);
  const fraction = String(scaled % 1000).padStart(3, '0').replace(/0+$/, '');

  return fraction ? `${whole}.${fraction}` : String(whole);
}

function maxScoreText(raw: unknown): string | null {
  const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';

  // DECIMAL(8,3): up to 5 integer digits; must be greater than zero.
  return /^\d{1,5}(?:\.\d{1,3})?$/.test(text) && /[1-9]/.test(text) ? text : null;
}

function text(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

/** Validate rows of a draft. Weight total is checked separately because drafts may be incomplete. */
export function parseCriteria(rows: unknown[]): { criteria: ParsedCriterion[]; errors: string[] } {
  const errors: string[] = [];
  const criteria: ParsedCriterion[] = [];
  const codes = new Map<string, number>();
  const sequences = new Map<number, number>();

  rows.forEach((row, index) => {
    const label = `Tiêu chí ${index + 1}`;

    if (typeof row !== 'object' || row === null || Array.isArray(row)) {
      errors.push(`${label}: Dữ liệu không hợp lệ.`);

      return;
    }

    const input = row as Record<string, unknown>;
    const code = text(input.code);
    const name = text(input.name);
    const description = text(input.description);
    const scaledWeight = percentToScaled(input.weight);
    const maxScore = maxScoreText(input.maxScore);
    const sequence = typeof input.sequence === 'number' ? input.sequence : Number(text(input.sequence) || Number.NaN);
    let valid = true;

    if (!code || code.length > 40) {
      errors.push(`${label}: Mã bắt buộc, tối đa 40 ký tự.`);
      valid = false;
    }

    if (!name || name.length > 150) {
      errors.push(`${label}: Tên bắt buộc, tối đa 150 ký tự.`);
      valid = false;
    }

    if (!description || description.length > 5000) {
      errors.push(`${label}: Mô tả các mức điểm bắt buộc, tối đa 5.000 ký tự.`);
      valid = false;
    }

    if (scaledWeight === null) {
      errors.push(`${label}: Trọng số phải lớn hơn 0 và không quá 100 (tối đa 3 chữ số thập phân).`);
      valid = false;
    }

    if (maxScore === null) {
      errors.push(`${label}: Điểm tối đa phải lớn hơn 0 (tối đa 5 chữ số nguyên, 3 chữ số thập phân).`);
      valid = false;
    }

    if (!Number.isInteger(sequence) || sequence < 1 || sequence > 1000) {
      errors.push(`${label}: Thứ tự phải là số nguyên từ 1 đến 1000.`);
      valid = false;
    }

    if (code) {
      const first = codes.get(code);

      if (first !== undefined) {
        errors.push(`${label}: Mã "${code}" trùng với tiêu chí ${first + 1}.`);
        valid = false;
      } else {
        codes.set(code, index);
      }
    }

    if (Number.isInteger(sequence)) {
      const first = sequences.get(sequence);

      if (first !== undefined) {
        errors.push(`${label}: Thứ tự ${sequence} trùng với tiêu chí ${first + 1}.`);
        valid = false;
      } else {
        sequences.set(sequence, index);
      }
    }

    if (valid && scaledWeight !== null && maxScore !== null) {
      criteria.push({
        code,
        name,
        description,
        scaledWeight,
        weightFraction: scaledToFraction(scaledWeight),
        maxScore,
        sequence,
      });
    }
  });

  return { criteria, errors };
}

/** Publish rules on top of row validity: at least one criterion and an exact total of 100%. */
export function publishErrors(criteria: ParsedCriterion[]): string[] {
  if (criteria.length === 0) {
    return ['Rubric chưa có tiêu chí nào. Thêm ít nhất một tiêu chí trước khi công bố.'];
  }

  const total = criteria.reduce((sum, criterion) => sum + criterion.scaledWeight, 0);

  return total === FULL_WEIGHT
    ? []
    : [`Tổng trọng số là ${formatScaled(total)}%, phải bằng đúng 100%.`];
}
