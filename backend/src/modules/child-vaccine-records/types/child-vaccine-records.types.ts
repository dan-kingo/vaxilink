export type ChildVaccineRecord = {
  id: string;
  child_id: string;
  vaccine_id: string;
  dose_number: number;
  administered_on: string;
  recorded_by_profile_id: string | null;
  facility_id: string | null;
  batch_number: string | null;
  notes: string | null;
  source: "offline" | "web" | "sync";
  created_at: string;
  updated_at: string;
};

export type ChildVaccineRecordCreate = {
  child_id: string;
  vaccine_id: string;
  dose_number: number;
  administered_on: string;
  facility_id?: string | null | undefined;
  batch_number?: string | null | undefined;
  notes?: string | null | undefined;
  source?: "offline" | "web" | "sync" | undefined;
};
