export type Clinic = {
  id: string;
  clinic_code: string | null;
  name: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  distance_km?: number | undefined;
};

export type ClinicCreate = {
  clinic_code?: string | null | undefined;
  name: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  phone?: string | null | undefined;
};

export type ClinicUpdate = {
  clinic_code?: string | null | undefined;
  name?: string | undefined;
  address_line?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  phone?: string | null | undefined;
  is_active?: boolean | undefined;
};

export type ClinicCsvRow = {
  name: string;
  clinic_code?: string | undefined;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line?: string | undefined;
  latitude?: number | undefined;
  longitude?: number | undefined;
  phone?: string | undefined;
};
