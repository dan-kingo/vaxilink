import { useQuery } from "@tanstack/react-query"
import { computeSchedule } from "@/api/schedules"
import type { ComputedDose } from "@/api/schedules"

export function useChildSchedule(childId: string | undefined) {
  return useQuery({
    queryKey: ["schedule", childId],
    queryFn: async () => {
      if (!childId) throw new Error("Child ID is required")
      const response = await computeSchedule(childId)
      return (response.data.data ?? []) as ComputedDose[]
    },
    staleTime: 2 * 60 * 1000,
    enabled: !!childId,
  })
}
