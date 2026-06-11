import { client } from "./client";
import type { ApiResponse } from "@/types/api";

export type ImmunizationCardData = {
  child: {
    first_name: string;
    last_name: string | null;
    sex: string;
    date_of_birth: string;
    age_months: number;
    photo_url: string | null;
  };
  caregiver: {
    full_name: string | null;
    phone: string | null;
  } | null;
  area: {
    kebele: string;
    woreda: string;
    zone: string;
    region: string;
  };
  records: {
    vaccine_name: string;
    dose_number: number;
    administered_on: string;
    facility_name: string | null;
    batch_number: string | null;
  }[];
  upcoming: {
    vaccine_name: string;
    dose_number: number;
    due_date: string;
    status: string;
  }[];
  summary: {
    total_given: number;
    total_due: number;
    total_upcoming: number;
    completion_percentage: number;
  };
};

export function getImmunizationCard(childId: string) {
  return client.get<ApiResponse<ImmunizationCardData>>(
    `/immunization-card/${childId}`,
  );
}
