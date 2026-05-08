/**
 * useReviewReplyMutations — three scoped mutations for one review row.
 *
 * Each row instantiates its own hook so `isPending` + `error` state is
 * naturally scoped to that row. All three mutations invalidate
 * `["reviews"]` on success so the list refetches with the persisted
 * change (proves the handler's mutate-in-place fix is wired through).
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Review } from "@/types/review";

export function useReviewReplyMutations(reviewId: string) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["reviews"] }).catch(() => {});

  const create = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiClient.post<Review>(`/reviews/${reviewId}/reply`, {
        text,
      });
      return res.data;
    },
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiClient.patch<Review>(`/reviews/${reviewId}/reply`, {
        text,
      });
      return res.data;
    },
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/reviews/${reviewId}/reply`);
    },
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}
