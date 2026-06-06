export type HomeVisit = {
  id: string;
  hew_profile_id: string;
  child_id: string | null;
  household_id: string | null;
  scheduled_for: string;
  visit_purpose: string;
  status: "planned" | "completed" | "missed" | "cancelled";
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HomeVisitCreate = {
  child_id?: string | null | undefined;
  household_id?: string | null | undefined;
  scheduled_for: string;
  visit_purpose: string;
  notes?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
};

export type HomeVisitUpdate = {
  scheduled_for?: string | undefined;
  visit_purpose?: string | undefined;
  status?: "planned" | "completed" | "missed" | "cancelled" | undefined;
  notes?: string | null | undefined;
  latitude?: number | null | undefined;
  longitude?: number | null | undefined;
  completed_at?: string | null | undefined;
};
