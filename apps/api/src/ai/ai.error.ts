export type PromptPurpose =
  | 'INTERVIEW'
  | 'HINT'
  | 'FEEDBACK'
  | 'EVALUATION'
  | 'REFACTOR'
  | 'CONTENT'
  | 'CV'
  | 'QUESTIONNAIRE_ANALYSIS'
  | 'ASSISTANT'
  | 'GRADING';

/** Stable error codes stored in `ma_loi` columns when an AI task fails. */
export class AiError extends Error {
  constructor(
    readonly code: 'AI_NOT_CONFIGURED' | 'AI_TIMEOUT' | 'AI_BAD_OUTPUT' | 'AI_ERROR' | 'AI_NO_PROMPT',
    message: string,
  ) {
    super(message);
  }
}
