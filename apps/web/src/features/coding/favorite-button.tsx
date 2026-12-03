"use client";

import { Star } from "lucide-react";
import { useActionState } from "react";

import { setFavoriteAction, type FavoriteState } from "@/features/coding/actions";

export function FavoriteButton({
  problemId,
  isFavorite,
}: {
  problemId: string;
  isFavorite: boolean;
}) {
  const [state, formAction, pending] = useActionState<FavoriteState, FormData>(setFavoriteAction, null);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="problemId" value={problemId} />
      <input type="hidden" name="favorite" value={String(!isFavorite)} />
      <span
        role="status"
        aria-live="polite"
        className={state?.ok === false ? "max-w-40 text-xs text-destructive" : "sr-only"}
      >
        {state?.message}
      </span>
      <button
        type="submit"
        disabled={pending}
        aria-label={isFavorite ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
        aria-pressed={isFavorite}
        className="btn btn-quiet size-10 px-0 text-muted-foreground"
      >
        <Star className={isFavorite ? "size-5 fill-warning text-warning" : "size-5"} />
      </button>
    </form>
  );
}
