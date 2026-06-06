export type FollowUp = {
  id: string;
  child_id: string;
  hew_profile_id: string | null;
  scheduled_for: string;
  status: "planned" | "completed" | "missed" | "cancelled";
  priority_rank: number;
  notes: string | null;
  created_by_profile_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FollowUpCreate = {
  child_id: string;
  hew_profile_id?: string | null | undefined;
  scheduled_for: string;
  priority_rank?: number | undefined;
  notes?: string | null | undefined;
};

export type FollowUpUpdate = {
  scheduled_for?: string | undefined;
  status?: "planned" | "completed" | "missed" | "cancelled" | undefined;
  priority_rank?: number | undefined;
  notes?: string | null | undefined;
  completed_at?: string | null | undefined;
};

export type FollowUpWithChild = FollowUp & {
  child_name?: string;
  child_dob?: string;
};
