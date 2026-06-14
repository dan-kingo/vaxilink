import { api } from "@/lib/axios";
import type { ApiSuccess } from "@/types/api";
import type { ChildVaccineRecord, ChildVaccineRecordCreate } from "@/types/models";

// Nested under a child: /children/:childId/vaccine-records

export async function listVaccineRecords(childId: string): Promise<ChildVaccineRecord[]> {
  const res = await api.get<ApiSuccess<ChildVaccineRecord[]>>(
    `/children/${childId}/vaccine-records`,
  );
  return res.data.data;
}

export async function createVaccineRecord(
  childId: string,
  payload: ChildVaccineRecordCreate,
): Promise<ChildVaccineRecord> {
  const res = await api.post<ApiSuccess<ChildVaccineRecord>>(
    `/children/${childId}/vaccine-records`,
    payload,
  );
  return res.data.data;
}
