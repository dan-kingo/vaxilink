import { client } from "./client";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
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

export type DownloadResult = {
  uri: string;
  shared: boolean;
};

/**
 * Downloads the immunization card PDF and hands it to the OS share/save sheet
 * so the user can save it to Files/Downloads/Drive, print, or share it.
 *
 * The file is written to the app cache first (a temp location the user cannot
 * browse), then `Sharing.shareAsync` lets the user pick the final destination.
 */
export async function downloadImmunizationCard(
  childId: string,
  childName?: string,
): Promise<DownloadResult> {
  const { session } = useAuthStore.getState();

  if (!session?.accessToken) {
    throw new Error("Authentication required");
  }

  const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!baseDir) {
    throw new Error("Unable to access local storage for downloads.");
  }

  const safeName = (childName ?? "card")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "card";
  const fileName = `Immunization_Card_${safeName}.pdf`;
  const fileUri = `${baseDir}${fileName}`;
  const url = `${config.apiUrl}/immunization-card/${childId}/download`;

  const result = await FileSystem.downloadAsync(url, fileUri, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
    },
  });

  if (result.status !== 200) {
    throw new Error(`Download failed (status ${result.status}).`);
  }

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(result.uri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
      dialogTitle: "Save or share immunization card",
    });
    return { uri: result.uri, shared: true };
  }

  return { uri: result.uri, shared: false };
}
