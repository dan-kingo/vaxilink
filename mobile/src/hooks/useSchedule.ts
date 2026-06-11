import { useQuery, useQueries } from "@tanstack/react-query"
import { computeSchedule } from "@/api/schedules"
import type { ComputedDose } from "@/api/schedules"

type ChildSchedule = {
  childId: string
  childName: string
  doses: ComputedDose[]
}

export function useChildSchedule(childId: string | undefined) {
  return useQuery({
    queryKey: ["schedule", childId],
    queryFn: async () => {
      if (!childId) throw new Error("Child ID is required")
      const response = await computeSchedule(childId)
      return response.data.data as ComputedDose[]
    },
    staleTime: 2 * 60 * 1000,
    enabled: !!childId,
  })
}

export function useSchedules(children: { id: string; first_name: string; last_name: string | null }[]) {
  const results = useQueries({
    queries: children.map((child) => ({
      queryKey: ["schedule", child.id],
      queryFn: async () => {
        const response = await computeSchedule(child.id)
        const doses = (response.data.data ?? []) as ComputedDose[]
        return {
          childId: child.id,
          childName: [child.first_name, child.last_name].filter(Boolean).join(" "),
          doses,
        } as ChildSchedule
      },
      staleTime: 2 * 60 * 1000,
      enabled: children.length > 0,
    })),
  })

  const isLoading = results.some((r) => r.isLoading)
  const isError = results.some((r) => r.isError)
  const data = results
    .filter((r) => r.data)
    .map((r) => r.data as ChildSchedule)

  const allDoses = data.flatMap((cs) =>
    (cs.doses ?? []).map((d) => ({ ...d, childId: cs.childId, childName: cs.childName })),
  )

  const dueDoses = allDoses.filter((d) => d.status === "due").sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
  )

  const upcomingDoses = allDoses.filter((d) => d.status === "upcoming").sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
  )

  const givenDoses = allDoses.filter((d) => d.status === "given").sort(
    (a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime(),
  )

  return {
    data,
    allDoses,
    dueDoses,
    upcomingDoses,
    givenDoses,
    isLoading,
    isError,
  }
}
