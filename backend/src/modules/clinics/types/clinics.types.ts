export type WorkingTimeEntry = {
  day: string;
  open: string;
  close: string;
};

export const AVAILABLE_SERVICES = [
  "vaccination",
  "child_immunization",
  "maternal_care",
  "health_education",
] as const;

export type AvailableService = (typeof AVAILABLE_SERVICES)[number];

export type Clinic = {
  id: string;
  clinic_code: string;
  name: string;
  region: string;
  zone: string;
  woreda: string;
  facility_type: string | null;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  address_line: string | null;
  working_time: WorkingTimeEntry[] | null;
  available_services: string[] | null;
  open_now: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  distance_km?: number | undefined;
};

export type ClinicCreate = {
  name: string;
  region: string;
  zone: string;
  woreda: string;
  facility_type?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  rating?: number | null | undefined;
  address_line?: string | null | undefined;
  working_time?: WorkingTimeEntry[] | null | undefined;
  available_services?: string[] | null | undefined;
};

export type ClinicUpdate = {
  name?: string | undefined;
  region?: string | undefined;
  zone?: string | undefined;
  woreda?: string | undefined;
  facility_type?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  rating?: number | null | undefined;
  address_line?: string | null | undefined;
  working_time?: WorkingTimeEntry[] | null | undefined;
  available_services?: string[] | null | undefined;
  is_active?: boolean | undefined;
};

export type ClinicCsvRow = {
  name: string;
  region: string;
  zone: string;
  woreda: string;
  facility_type?: string | undefined;
  latitude?: number | undefined;
  longitude?: number | undefined;
};
