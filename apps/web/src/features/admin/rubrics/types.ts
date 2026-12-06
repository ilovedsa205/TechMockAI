export type RubricVersionSummary = {
  id: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
  criteriaCount: number;
  weightTotalPercent: string;
  weightTotalExact: boolean;
};

export type RubricRow = { id: string; code: string; name: string; isActive: boolean; versions: RubricVersionSummary[] };

export type CriterionRow = { code: string; name: string; description: string; weightPercent: string; maxScore: string; sequence: number };

export type RubricVersionDetail = {
  id: string;
  rubricId: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
  rubric: { id: string; code: string; name: string; isActive: boolean };
  admin: { fullName: string };
  criteria: CriterionRow[];
  weightTotalPercent: string;
};

export type RubricFormState = { errors?: string[]; message?: string; /** Serialized criteria as last saved. */ saved?: string };
