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
};

export type ClinicUpdate = {
  name?: string | undefined;
  region?: string | undefined;
  zone?: string | undefined;
  woreda?: string | undefined;
  facility_type?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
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
