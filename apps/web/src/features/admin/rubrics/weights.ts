/**
 * Weights are percentages with up to 3 decimals. All sums use integers in units of 0.001 percent
 * (100% = 100000), mirroring the server, so 33.333 + 33.333 + 33.334 is exactly 100.
 */
export const FULL_WEIGHT = 100000;

export type EditorRow = {
  key: number;
  code: string;
  name: string;
  description: string;
  weight: string;
  maxScore: string;
  sequence: string;
  /** Illustrative score typed by the admin for the conversion preview; never saved. */
  sample: string;
};

export function percentToScaled(raw: string): number | null {
  const match = /^(\d{1,3})(?:\.(\d{1,3}))?$/.exec(raw.trim());

  if (!match) {
    return null;
  }

  const scaled = Number(match[1]) * 1000 + Number((match[2] ?? "").padEnd(3, "0"));

  return scaled > 0 && scaled <= FULL_WEIGHT ? scaled : null;
}

export function formatScaled(scaled: number): string {
  const whole = Math.trunc(scaled / 1000);
  const fraction = String(scaled % 1000).padStart(3, "0").replace(/0+$/, "");

  return fraction ? `${whole}.${fraction}` : String(whole);
}

const validMaxScore = (raw: string) => /^\d{1,5}(?:\.\d{1,3})?$/.test(raw.trim()) && /[1-9]/.test(raw);

/** Row-level problems keyed by row key, using the same rules the server applies. */
export function validateRows(rows: EditorRow[]): Map<number, string[]> {
  const problems = new Map<number, string[]>();
  const codes = new Map<string, number>();
  const sequences = new Map<number, number>();

  rows.forEach((row, index) => {
    const list: string[] = [];
    const code = row.code.trim();
    const sequence = Number(row.sequence);

    if (!code) list.push("Nhập mã tiêu chí.");
    else if (code.length > 40) list.push("Mã tối đa 40 ký tự.");

    if (!row.name.trim()) list.push("Nhập tên tiêu chí.");
    if (!row.description.trim()) list.push("Nhập mô tả các mức điểm.");
    if (percentToScaled(row.weight) === null) list.push("Trọng số phải lớn hơn 0 và không quá 100 (tối đa 3 chữ số thập phân).");
    if (!validMaxScore(row.maxScore)) list.push("Điểm tối đa phải lớn hơn 0 (tối đa 3 chữ số thập phân).");
    if (!Number.isInteger(sequence) || sequence < 1 || sequence > 1000) list.push("Thứ tự là số nguyên từ 1 đến 1000.");

    if (code) {
      const other = codes.get(code);

      if (other !== undefined) list.push(`Mã trùng với tiêu chí ở hàng ${other + 1}.`);
      else codes.set(code, index);
    }

    if (Number.isInteger(sequence)) {
      const other = sequences.get(sequence);

      if (other !== undefined) list.push(`Thứ tự trùng với hàng ${other + 1}.`);
      else sequences.set(sequence, index);
    }

    if (list.length) {
      problems.set(row.key, list);
    }
  });

  return problems;
}

export function totalScaled(rows: EditorRow[]): number {
  return rows.reduce((sum, row) => sum + (percentToScaled(row.weight) ?? 0), 0);
}

/** (score / max) * weight, in percentage points of the 100 scale. Display only. */
export function converted(row: EditorRow): number | null {
  const weight = percentToScaled(row.weight);
  const max = Number(row.maxScore);
  const score = Number(row.sample);

  if (weight === null || !(max > 0) || row.sample.trim() === "" || !Number.isFinite(score) || score < 0) {
    return null;
  }

  return (score / max) * (weight / 1000);
}

export function serialize(rows: EditorRow[]): string {
  return JSON.stringify(
    rows.map((row) => ({
      code: row.code.trim(),
      name: row.name.trim(),
      description: row.description.trim(),
      weight: row.weight.trim(),
      maxScore: row.maxScore.trim(),
      sequence: Number(row.sequence),
    })),
  );
}
