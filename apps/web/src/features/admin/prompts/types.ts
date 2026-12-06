export type AiConfigSummary = { id: string; providerName: string; modelName: string; isActive: boolean };

export type AiConfiguration = AiConfigSummary & { parameters: Record<string, unknown>; usedByVersions: number };

export type PurposeInfo = { purpose: string; label: string; variables: string[]; required: boolean };

export type PromptTemplateRow = {
  id: string;
  code: string;
  name: string;
  purpose: string;
  isActive: boolean;
  versionCount: number;
  latestVersion: {
    id: string;
    versionNumber: number;
    createdAt: string;
    aiConfiguration: AiConfigSummary;
    admin: { fullName: string };
  } | null;
};

export type PromptVersion = {
  id: string;
  versionNumber: number;
  content: string;
  createdAt: string;
  aiConfiguration: AiConfigSummary;
  admin: { fullName: string };
};

export type PromptTemplateDetail = {
  id: string;
  code: string;
  name: string;
  purpose: string;
  isActive: boolean;
  variables: string[];
  versions: PromptVersion[];
};

export type PreviewResult = { rendered: string; variables: string[]; problems: string[] };

export type PreviewState = { result?: PreviewResult; errors?: string[] };
