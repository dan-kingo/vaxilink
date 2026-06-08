import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  Clinic,
  ClinicCreate,
  ClinicUpdate,
  ClinicCsvRow,
  WorkingTimeEntry,
} from "../types/clinics.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, clinic_code, name, region, zone, woreda, facility_type, latitude, longitude, rating, address_line, working_time, available_services, is_active, created_at, updated_at";

const EARTH_RADIUS_KM = 6371;

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function computeOpenNow(
  workingTime: WorkingTimeEntry[] | null | undefined,
): boolean {
  if (!workingTime || workingTime.length === 0) return false;

  const now = new Date();
  const currentDay = WEEKDAYS[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todaySchedule = workingTime.find((entry) => entry.day === currentDay);
  if (!todaySchedule) return false;

  const [openHour, openMin] = todaySchedule.open.split(":").map(Number);
  const [closeHour, closeMin] = todaySchedule.close.split(":").map(Number);

  const openMinutes = (openHour ?? 0) * 60 + (openMin ?? 0);
  const closeMinutes = (closeHour ?? 0) * 60 + (closeMin ?? 0);

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

function enrichWithOpenNow<
  T extends { working_time: WorkingTimeEntry[] | null },
>(clinic: T): T & { open_now: boolean } {
  return {
    ...clinic,
    open_now: computeOpenNow(clinic.working_time),
  };
}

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

function generateClinicCode(name: string): string {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createClinic(input: ClinicCreate): Promise<Clinic> {
  const clinic_code = generateClinicCode(input.name);

  const { data, error } = await supabase
    .from("clinics")
    .insert({
      clinic_code,
      name: input.name,
      region: input.region,
      zone: input.zone,
      woreda: input.woreda,
      facility_type: input.facility_type ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      rating: input.rating ?? null,
      address_line: input.address_line ?? null,
      working_time: input.working_time ?? null,
      available_services: input.available_services ?? null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505")
      throw new ApiError("A clinic with this name already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return enrichWithOpenNow(data as Clinic);
}

export async function getClinicById(
  id: string,
  userLat?: number | undefined,
  userLon?: number | undefined,
): Promise<Clinic> {
  const { data, error } = await supabase
    .from("clinics")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Clinic not found", 404);

  const clinic = enrichWithOpenNow(data as Clinic);

  if (
    userLat !== undefined &&
    userLon !== undefined &&
    clinic.latitude &&
    clinic.longitude
  ) {
    clinic.distance_km =
      Math.round(
        haversineDistance(userLat, userLon, clinic.latitude, clinic.longitude) *
          100,
      ) / 100;
  }

  return clinic;
}

export async function listClinics(params: {
  page: number;
  limit: number;
  region?: string | undefined;
  zone?: string | undefined;
  woreda?: string | undefined;
  services?: string[] | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("clinics")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("name", { ascending: true });

  if (params.region) query = query.eq("region", params.region);
  if (params.zone) query = query.eq("zone", params.zone);
  if (params.woreda) query = query.eq("woreda", params.woreda);
  if (params.services && params.services.length > 0) {
    // filter clinics that offer any of the requested services
    query = query.overlaps("available_services", params.services as string[]);
  }

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: ((data as Clinic[]) || []).map(enrichWithOpenNow),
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
  services?: string[] | undefined;
  search?: string | undefined;
}): Promise<Clinic[]> {
  const clinicsWithCoords = await getClinicsWithCoordinates(
    params.services,
    params.search,
  );

  const nearby: (Clinic & { distance_km: number })[] = [];

  for (const clinic of clinicsWithCoords) {
    const distance = haversineDistance(
      params.lat,
      params.lon,
      clinic.latitude!,
      clinic.longitude!,
    );
    if (distance <= params.radius_km) {
      nearby.push({ ...clinic, distance_km: Math.round(distance * 100) / 100 });
    }
  }

  nearby.sort((a, b) => a.distance_km - b.distance_km);

  return nearby.slice(0, params.limit).map(enrichWithOpenNow);
}

// Note: getClinicsWithCoordinates with optional services is implemented below.

async function getClinicsWithCoordinates(
  services?: string[] | undefined,
  search?: string | undefined,
): Promise<Clinic[]> {
  let query = supabase
    .from("clinics")
    .select(SELECT_FIELDS)
    .not("latitude", "is", null)
    .not("longitude", "is", null);

  if (services && services.length > 0) {
    query = query.overlaps("available_services", services as string[]);
  }

  if (search && search.trim().length > 0) {
    query = query.ilike("name", `%${search.trim()}%`);
  }

  const { data, error } = await query;

  if (error) throw new ApiError(error.message, 500);
  return (data as Clinic[]) || [];
}

export async function updateClinic(
  id: string,
  updates: ClinicUpdate,
): Promise<Clinic> {
  const safeFields: (keyof ClinicUpdate)[] = [
    "name",
    "region",
    "zone",
    "woreda",
    "facility_type",
    "latitude",
    "longitude",
    "rating",
    "address_line",
    "working_time",
    "available_services",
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

  if (payload.name) {
    payload.clinic_code = generateClinicCode(payload.name as string);
  }

  const { data, error } = await supabase
    .from("clinics")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505")
      throw new ApiError("A clinic with this name already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return enrichWithOpenNow(data as Clinic);
}

export async function deleteClinic(id: string): Promise<void> {
  const { error } = await supabase.from("clinics").delete().eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function bulkCreateClinics(rows: ClinicCsvRow[]): Promise<number> {
  let inserted = 0;

  for (const row of rows) {
    const clinic_code = generateClinicCode(row.name);

    const { error } = await supabase.from("clinics").insert({
      clinic_code,
      name: row.name,
      region: row.region,
      zone: row.zone,
      woreda: row.woreda,
      facility_type: row.facility_type ?? null,
      latitude: row.latitude ?? null,
      longitude: row.longitude ?? null,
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

    if (!row.name && !row.HF_Name) continue;

    const parsed: ClinicCsvRow = {
      name: row.name || row.HF_Name || "",
      region: row.region || row.Region || "",
      zone: row.zone || row.Zone || "",
      woreda: row.woreda || row.Woreda || "",
      facility_type: row.facility_type || row.HF_Type || undefined,
    };

    const latVal = row.latitude || row.Y || row.y || row.Latitude;
    const lonVal = row.longitude || row.X || row.x || row.Longitude;

    if (latVal) {
      const lat = parseFloat(latVal);
      if (lat >= -90 && lat <= 90) parsed.latitude = lat;
    }
    if (lonVal) {
      const lon = parseFloat(lonVal);
      if (lon >= -180 && lon <= 180) parsed.longitude = lon;
    }

    if (!parsed.name || !parsed.region || !parsed.zone || !parsed.woreda)
      continue;

    rows.push(parsed);
  }

  return rows;
}
