import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/api/homeVisits"
import { offlineWrite } from "@/offline/mutations"
import { generateId } from "@/store/syncStore"

type ListParams = Parameters<typeof api.listHomeVisits>[0]

export function useHomeVisits(params: ListParams) {
  return useQuery({
    queryKey: ["home-visits", params],
    queryFn: async () => (await api.listHomeVisits(params)).data.data,
  })
}

export function useCreateHomeVisit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: api.HomeVisitCreate) => {
      const localId = generateId()
      return offlineWrite<api.HomeVisit>({
        entity: "home_visits",
        action: "create",
        localId,
        payload: { ...data },
        request: async () => (await api.createHomeVisit(data)).data.data,
        optimistic: () => ({
          id: localId,
          hew_profile_id: "",
          child_id: data.child_id ?? null,
          household_id: data.household_id ?? null,
          scheduled_for: data.scheduled_for,
          visit_purpose: data.visit_purpose,
          status: data.status ?? "planned",
          notes: data.notes ?? null,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          completed_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["home-visits"] }),
  })
}

export function useCompleteHomeVisit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ visit, notes }: { visit: api.HomeVisit; notes?: string | null }) => {
      const completedAt = new Date().toISOString()
      return offlineWrite<api.HomeVisit>({
        entity: "home_visits",
        action: "update",
        localId: visit.id,
        // /sync requires the full identifying payload even for an update.
        payload: {
          id: visit.id,
          scheduled_for: visit.scheduled_for,
          visit_purpose: visit.visit_purpose,
          status: "completed",
          notes: notes ?? visit.notes,
          completed_at: completedAt,
        },
        request: async () => (await api.completeHomeVisit(visit.id, notes ?? undefined)).data.data,
        optimistic: () => ({
          ...visit,
          status: "completed",
          completed_at: completedAt,
          notes: notes ?? visit.notes,
        }),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["home-visits"] }),
  })
}
