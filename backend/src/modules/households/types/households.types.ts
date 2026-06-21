export type Household = {
  id: string;
  household_code: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type HouseholdCreate = {
  household_code: string;
  region_id: string;
  zone_id: string;
  woreda_id: string;
  kebele_id: string;
  address_line?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
};

export type HouseholdUpdate = {
  household_code?: string | undefined;
  address_line?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
};
