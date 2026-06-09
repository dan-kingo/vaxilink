import { client } from "./client";
import * as FileSystem from "expo-file-system";
import { config } from "@/config";
import { useAuthStore } from "@/store/authStore";
import type { ApiResponse } from "@/types/api";

export type ImmunizationCardData = {
  child: {
    first_name: string;
    last_name: string | null;
    sex: string;
    date_of_birth: string;
    age_months: number;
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
    `/immunization-cards/${childId}`,
  );
}

export async function downloadImmunizationCard(childId: string) {
  const { session } = useAuthStore.getState();

  if (!session?.accessToken) {
    throw new Error("Authentication required");
  }

  if (!FileSystem.documentDirectory) {
    throw new Error("Unable to access local storage for downloads.");
  }

  const fileName = `immunization_card_${childId}_${Date.now()}.pdf`;
  const fileUri = `${FileSystem.documentDirectory}${fileName}`;
  const url = `${config.apiUrl}/immunization-card/${childId}/download`;

  const result = await FileSystem.downloadAsync(url, fileUri, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
    },
  });

  return result;
}
