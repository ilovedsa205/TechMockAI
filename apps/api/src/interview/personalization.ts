import { normalize } from './knowledge-reference.js';

/** Short facts about the candidate taken from a confirmed CV or questionnaire. */
export interface ProfileFacts {
  skills: string[];
  role: string | null;
}

/**
 * Personalise a curated question without touching its words: the key-point grading compares the candidate's answer with the
 * reference of exactly this question. The server appends a prompt to use an example from the candidate's own profile,
 * preferring a skill that the topic or the question actually mentions.
 */
export function personalizeQuestion(question: string, facts: ProfileFacts, context: string): string {
  const haystack = normalize(context);
  const matched = facts.skills.filter((skill) => haystack.includes(normalize(skill)));
  const chosen = (matched.length ? matched : facts.skills).slice(0, 2);
  const source = chosen.length ? `công nghệ bạn đã dùng, như ${chosen.join(', ')}` : facts.role ? `vị trí ${facts.role} trong hồ sơ` : '';

  return source ? `${question.trim()} Nếu có thể, hãy lấy ví dụ từ ${source}.` : question;
}
