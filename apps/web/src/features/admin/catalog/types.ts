export type CatalogKind = "topics" | "positions";
export type CatalogRow = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sampleContent?: string | null;
  samplePositionId?: string | null;
  isPublicSample?: boolean;
  _count: { codingProblems: number; interviewSessions: number; knowledgeQuestions?: number; userProfiles?: number; sampleTopics?: number };
};
export type CatalogState = { errors?: string[]; fields?: { name?: string; description?: string }; message?: string };
