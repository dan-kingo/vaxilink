import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { Clinic, ClinicCreate, ClinicUpdate, ClinicCsvRow } from "../types/clinics.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, clinic_code, name, region_id, zone_id, woreda_id, kebele_id, address_line, latitude, longitude, phone, is_active, created_at, updated_at";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function verifyAreaChain(region_id: string, zone_id: string, woreda_id: string, kebele_id: string): Promise<void> {
  const { data: kebele, error: ke } = await supabase
    .from("kebeles")
    .select("woreda_id")
    .eq("id", kebele_id)
    .maybeSingle();

  if (ke) throw new ApiError(ke.message, 500);
  if (!kebele) throw new ApiError("kebele_id not found", 400);
  if (kebele.woreda_id !== woreda_id) throw new ApiError("kebele_id does not belong to given woreda_id", 400);

  const { data: woreda, error: we } = await supabase
    .from("woredas")
    .select("zone_id")
    .eq("id", woreda_id)
    .maybeSingle();

  if (we) throw new ApiError(we.message, 500);
  if (!woreda) throw new ApiError("woreda_id not found", 400);
  if (woreda.zone_id !== zone_id) throw new ApiError("woreda_id does not belong to given zone_id", 400);

  const { data: zone, error: ze } = await supabase
    .from("zones")
    .select("region_id")
    .eq("id", zone_id)
    .maybeSingle();

  if (ze) throw new ApiError(ze.message, 500);
  if (!zone) throw new ApiError("zone_id not found", 400);
  if (zone.region_id !== region_id) throw new ApiError("zone_id does not belong to given region_id", 400);
}

export async function createClinic(input: ClinicCreate): Promise<Clinic> {
  await verifyAreaChain(input.region_id, input.zone_id, input.woreda_id, input.kebele_id);

  const { data, error } = await supabase
    .from("clinics")
    .insert({
      clinic_code: input.clinic_code ?? null,
      name: input.name,
      region_id: input.region_id,
      zone_id: input.zone_id,
      woreda_id: input.woreda_id,
      kebele_id: input.kebele_id,
      address_line: input.address_line ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      phone: input.phone ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("A clinic with this name already exists in this area", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Clinic;
}

export async function getClinicById(id: string, userLat?: number | undefined, userLon?: number | undefined): Promise<Clinic> {
  const { data, error } = await supabase
    .from("clinics")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Clinic not found", 404);

  const clinic = data as Clinic;

  if (userLat !== undefined && userLon !== undefined && clinic.latitude && clinic.longitude) {
    clinic.distance_km = Math.round(haversineDistance(userLat, userLon, clinic.latitude, clinic.longitude) * 100) / 100;
  }

  return clinic;
}

export async function listClinics(params: {
  page: number;
  limit: number;
  region_id?: string | undefined;
  zone_id?: string | undefined;
  woreda_id?: string | undefined;
  kebele_id?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("clinics")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("name", { ascending: true });

  if (params.region_id) query = query.eq("region_id", params.region_id);
  if (params.zone_id) query = query.eq("zone_id", params.zone_id);
  if (params.woreda_id) query = query.eq("woreda_id", params.woreda_id);
  if (params.kebele_id) query = query.eq("kebele_id", params.kebele_id);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as Clinic[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function findNearbyClinics(params: {
  lat: number;
  lon: number;
  radius_km: number;
  limit: number;
}): Promise<Clinic[]> {
  const clinicsWithCoords = await getClinicsWithCoordinates();

  const nearby: (Clinic & { distance_km: number })[] = [];

  for (const clinic of clinicsWithCoords) {
    const distance = haversineDistance(params.lat, params.lon, clinic.latitude!, clinic.longitude!);
    if (distance <= params.radius_km) {
      nearby.push({ ...clinic, distance_km: Math.round(distance * 100) / 100 });
    }
  }

  nearby.sort((a, b) => a.distance_km - b.distance_km);

  return nearby.slice(0, params.limit);
}

async function getClinicsWithCoordinates(): Promise<Clinic[]> {
  const { data, error } = await supabase
    .from("clinics")
    .select(SELECT_FIELDS)
    .not("latitude", "is", null)
    .not("longitude", "is", null);

  if (error) throw new ApiError(error.message, 500);
  return (data as Clinic[]) || [];
}

export async function updateClinic(id: string, updates: ClinicUpdate): Promise<Clinic> {
  const safeFields: (keyof ClinicUpdate)[] = [
    "clinic_code",
    "name",
    "address_line",
    "latitude",
    "longitude",
    "phone",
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
    .from("clinics")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("A clinic with this name already exists in this area", 409);
    throw new ApiError(error.message, 400);
  }

  return data as Clinic;
}

export async function deleteClinic(id: string): Promise<void> {
  const { error } = await supabase
    .from("clinics")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function bulkCreateClinics(rows: ClinicCsvRow[]): Promise<number> {
  let inserted = 0;

  for (const row of rows) {
    const { error } = await supabase.from("clinics").insert({
      clinic_code: row.clinic_code ?? null,
      name: row.name,
      region_id: row.region_id,
      zone_id: row.zone_id,
      woreda_id: row.woreda_id,
      kebele_id: row.kebele_id,
      address_line: row.address_line ?? null,
      latitude: row.latitude ?? null,
      longitude: row.longitude ?? null,
      phone: row.phone ?? null,
    });

    if (!error) inserted++;
  }

  return inserted;
}

export function parseCsvBuffer(buffer: Buffer): ClinicCsvRow[] {
  const text = buffer.toString("utf-8").trim();
  const lines = text.split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0]!.split(",").map((h) => h.trim());

  const rows: ClinicCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i]!.split(",").map((v) => v.trim());
    if (values.length !== headers.length) continue;

    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]!] = values[j] ?? "";
    }

    if (!row.name || !row.region_id || !row.zone_id || !row.woreda_id || !row.kebele_id) continue;

    const parsed: ClinicCsvRow = {
      name: row.name,
      clinic_code: row.clinic_code || undefined,
      region_id: row.region_id,
      zone_id: row.zone_id,
      woreda_id: row.woreda_id,
      kebele_id: row.kebele_id,
      address_line: row.address_line || undefined,
      phone: row.phone || undefined,
    };

    if (row.latitude) parsed.latitude = parseFloat(row.latitude);
    if (row.longitude) parsed.longitude = parseFloat(row.longitude);

    rows.push(parsed);
  }

  return rows;
}
