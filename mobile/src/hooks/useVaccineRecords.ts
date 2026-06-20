import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/api/vaccineRecords"
import { offlineWrite } from "@/offline/mutations"
import { generateId } from "@/store/syncStore"

export function useVaccineRecords(childId: string | undefined) {
  return useQuery({
    queryKey: ["vaccine-records", childId],
    queryFn: async () => (await api.listVaccineRecords(childId!)).data.data,
    enabled: !!childId,
  })
}

export function useRecordVaccine(childId: string) {
  const qc = useQueryClient()
  // A child registered offline has a local_-prefixed id; the network POST would
  // 404, so queue directly and let sync remap child_id once the child lands.
  const childIsLocal = childId.startsWith("local_")

  return useMutation({
    mutationFn: (data: api.VaccineRecordCreate) => {
      const localId = generateId()
      return offlineWrite<api.ChildVaccineRecord>({
        entity: "vaccine_records",
        action: "create",
        localId,
        forceQueue: childIsLocal,
        payload: { child_id: childId, source: "offline", ...data },
        request: async () => (await api.createVaccineRecord(childId, data)).data.data,
        optimistic: () => ({
          id: localId,
          child_id: childId,
          vaccine_id: data.vaccine_id,
          dose_number: data.dose_number,
          administered_on: data.administered_on,
          recorded_by_profile_id: null,
          facility_id: data.facility_id ?? null,
          batch_number: data.batch_number ?? null,
          notes: data.notes ?? null,
          source: "offline",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vaccine-records", childId] })
      qc.invalidateQueries({ queryKey: ["immunization-card", childId] })
    },
  })
}
