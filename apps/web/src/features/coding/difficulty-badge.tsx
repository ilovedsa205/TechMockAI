import type { Difficulty } from "@/types/api";

export const difficultyLabels: Record<Difficulty, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
};

const styles: Record<Difficulty, string> = {
  EASY: "pill-success",
  MEDIUM: "pill-warning",
  HARD: "pill-danger",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`pill ${styles[difficulty]}`}>{difficultyLabels[difficulty]}</span>;
}
