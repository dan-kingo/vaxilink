import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/api/followUps"
import { offlineWrite } from "@/offline/mutations"
import { generateId } from "@/store/syncStore"

type ListParams = Parameters<typeof api.listFollowUps>[0]

export function useFollowUps(params: ListParams) {
  return useQuery({
    queryKey: ["follow-ups", params],
    queryFn: async () => (await api.listFollowUps(params)).data.data,
  })
}

export function useCreateFollowUp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: api.FollowUpCreate) => {
      const localId = generateId()
      const childIsLocal = data.child_id.startsWith("local_")
      return offlineWrite<api.FollowUp>({
        entity: "follow_ups",
        action: "create",
        localId,
        forceQueue: childIsLocal,
        payload: { ...data },
        request: async () => (await api.createFollowUp(data)).data.data,
        optimistic: () => ({
          id: localId,
          child_id: data.child_id,
          hew_profile_id: null,
          scheduled_for: data.scheduled_for,
          status: data.status ?? "planned",
          priority_rank: data.priority_rank ?? 0,
          notes: data.notes ?? null,
          created_by_profile_id: null,
          completed_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["follow-ups"] }),
  })
}
