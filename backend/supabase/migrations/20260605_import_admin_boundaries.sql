-- Import script for Ethiopia administrative boundaries
-- Required raw columns: R_NAME, R_CODE, Z_NAME, Z_CODE, W_NAME, W_CODE, RK_NAME, RK_CODE
-- The script deduplicates by names at each hierarchy level and then builds
-- regions -> zones -> woredas -> kebeles with parent linkage.

BEGIN;

CREATE TEMP TABLE admin_boundaries_stage (
  r_name text,
  r_code text,
  z_name text,
  z_code text,
  w_name text,
  w_code text,
  rk_name text,
  rk_code text
) ON COMMIT DROP;

-- Load your CSV into the staging table.
-- If you use the Supabase SQL editor, paste the CSV into the table via the Table Editor first,
-- or run this script through psql and uncomment COPY below.
-- COPY admin_boundaries_stage FROM '/path/to/Ethiopia_AdminBoundaries.csv' WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ESCAPE '"', NULL '');

WITH normalized AS (
  SELECT
    nullif(btrim(r_name), '') AS r_name,
    upper(nullif(btrim(r_code), '')) AS r_code,
    nullif(btrim(z_name), '') AS z_name,
    upper(nullif(btrim(z_code), '')) AS z_code,
    nullif(btrim(w_name), '') AS w_name,
    upper(nullif(btrim(w_code), '')) AS w_code,
    nullif(btrim(rk_name), '') AS rk_name,
    upper(nullif(btrim(rk_code), '')) AS rk_code
  FROM admin_boundaries_stage
),
region_rows AS (
  SELECT DISTINCT ON (lower(r_name))
    r_name,
    r_code
  FROM normalized
  WHERE r_name IS NOT NULL
    AND r_code IS NOT NULL
  ORDER BY lower(r_name), r_code
),
inserted_regions AS (
  INSERT INTO public.regions (code, name, is_active)
  SELECT r_code, r_name, true
  FROM region_rows
  ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      is_active = true
  RETURNING id, code, name
),
zone_rows AS (
  SELECT DISTINCT ON (lower(r_name), lower(z_name))
    r_name,
    z_name,
    r_code,
    z_code
  FROM normalized
  WHERE r_name IS NOT NULL
    AND z_name IS NOT NULL
    AND r_code IS NOT NULL
    AND z_code IS NOT NULL
  ORDER BY lower(r_name), lower(z_name), z_code
),
inserted_zones AS (
  INSERT INTO public.zones (region_id, code, name, is_active)
  SELECT r.id, z.z_code, z.z_name, true
  FROM zone_rows z
  JOIN public.regions r
    ON r.code = z.r_code
  ON CONFLICT (region_id, code) DO UPDATE
  SET name = EXCLUDED.name,
      is_active = true
  RETURNING id, region_id, code, name
),
woreda_rows AS (
  SELECT DISTINCT ON (lower(r_name), lower(z_name), lower(w_name))
    r_name,
    z_name,
    w_name,
    r_code,
    z_code,
    w_code
  FROM normalized
  WHERE r_name IS NOT NULL
    AND z_name IS NOT NULL
    AND w_name IS NOT NULL
    AND r_code IS NOT NULL
    AND z_code IS NOT NULL
    AND w_code IS NOT NULL
  ORDER BY lower(r_name), lower(z_name), lower(w_name), w_code
),
inserted_woredas AS (
  INSERT INTO public.woredas (zone_id, code, name, is_active)
  SELECT z.id, w.w_code, w.w_name, true
  FROM woreda_rows w
  JOIN public.regions r
    ON r.code = w.r_code
  JOIN public.zones z
    ON z.region_id = r.id
   AND z.code = w.z_code
  ON CONFLICT (zone_id, code) DO UPDATE
  SET name = EXCLUDED.name,
      is_active = true
  RETURNING id, zone_id, code, name
),
kebele_rows AS (
  SELECT DISTINCT ON (lower(r_name), lower(z_name), lower(w_name), lower(rk_name))
    r_name,
    z_name,
    w_name,
    rk_name,
    r_code,
    z_code,
    w_code,
    rk_code
  FROM normalized
  WHERE r_name IS NOT NULL
    AND z_name IS NOT NULL
    AND w_name IS NOT NULL
    AND rk_name IS NOT NULL
    AND r_code IS NOT NULL
    AND z_code IS NOT NULL
    AND w_code IS NOT NULL
    AND rk_code IS NOT NULL
  ORDER BY lower(r_name), lower(z_name), lower(w_name), lower(rk_name), rk_code
)
INSERT INTO public.kebeles (woreda_id, code, name, is_active)
SELECT w.id, k.rk_code, k.rk_name, true
FROM kebele_rows k
JOIN public.regions r
  ON r.code = k.r_code
JOIN public.zones z
  ON z.region_id = r.id
 AND z.code = k.z_code
JOIN public.woredas w
  ON w.zone_id = z.id
 AND w.code = k.w_code
ON CONFLICT (woreda_id, code) DO UPDATE
SET name = EXCLUDED.name,
    is_active = true;

COMMIT;

-- Optional sanity checks after import:
-- SELECT count(*) FROM public.regions;
-- SELECT count(*) FROM public.zones;
-- SELECT count(*) FROM public.woredas;
-- SELECT count(*) FROM public.kebeles;

-- If you want a one-file import from SQL editor, load the raw rows into admin_boundaries_stage first,
-- then execute this script in the same transaction.
