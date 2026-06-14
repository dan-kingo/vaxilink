import { api } from "@/lib/axios";
import type { ApiSuccess, MessageResponse } from "@/types/api";
import type { Vaccine, VaccineCreate, VaccineUpdate } from "@/types/models";

export async function listVaccines(): Promise<Vaccine[]> {
  const res = await api.get<ApiSuccess<Vaccine[]>>("/vaccines");
  return res.data.data;
}

export async function getVaccine(id: string): Promise<Vaccine> {
  const res = await api.get<ApiSuccess<Vaccine>>(`/vaccines/${id}`);
  return res.data.data;
}

export async function createVaccine(payload: VaccineCreate): Promise<Vaccine> {
  const res = await api.post<ApiSuccess<Vaccine>>("/vaccines", payload);
  return res.data.data;
}

export async function updateVaccine(id: string, payload: VaccineUpdate): Promise<Vaccine> {
  const res = await api.put<ApiSuccess<Vaccine>>(`/vaccines/${id}`, payload);
  return res.data.data;
}

export async function deleteVaccine(id: string): Promise<MessageResponse> {
  const res = await api.delete<ApiSuccess<MessageResponse>>(`/vaccines/${id}`);
  return res.data.data;
}
