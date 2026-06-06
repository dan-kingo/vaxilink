export type Vaccine = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type VaccineCreate = {
  code: string;
  name: string;
  description?: string | null | undefined;
};

export type VaccineUpdate = {
  code?: string | undefined;
  name?: string | undefined;
  description?: string | null | undefined;
  is_active?: boolean | undefined;
};
