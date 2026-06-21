import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Vaccine, VaccineCreate, VaccineUpdate } from "../types/vaccines.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS = "id, code, name, description, is_active, created_at, updated_at";

export async function createVaccine(input: VaccineCreate): Promise<Vaccine> {
  const { data, error } = await supabase
    .from("vaccine_catalog")
    .insert({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Vaccine with this code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Vaccine;
}

export async function getVaccineById(id: string): Promise<Vaccine> {
  const { data, error } = await supabase
    .from("vaccine_catalog")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Vaccine not found", 404);

  return data as Vaccine;
}

export async function listVaccines() {
  const { data, error } = await supabase
    .from("vaccine_catalog")
    .select(SELECT_FIELDS)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) throw new ApiError(error.message, 500);
  return (data as Vaccine[]) || [];
}

export async function updateVaccine(id: string, updates: VaccineUpdate): Promise<Vaccine> {
  const safeFields: (keyof VaccineUpdate)[] = [
    "code",
    "name",
    "description",
    "is_active",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of safeFields) {
    const val = updates[field];
    if (val !== undefined) {
      payload[field] = val;
    }
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("vaccine_catalog")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Vaccine with this code already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Vaccine;
}

export async function deleteVaccine(id: string): Promise<void> {
  // Soft delete: immunization_schedule_rules and child_vaccine_records reference
  // this row, so retire it instead of hard-deleting; listVaccines hides it.
  const { error } = await supabase
    .from("vaccine_catalog")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}
