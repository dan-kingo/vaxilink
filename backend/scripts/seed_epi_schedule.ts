/**
 * Seed script: Ethiopian EPI vaccination schedule
 *
 * Run: npx tsx scripts/seed_epi_schedule.ts
 *
 * Populates vaccine_catalog and immunization_schedule_rules
 * based on the Ethiopian Expanded Programme on Immunization.
 */

import { getSupabaseClient } from "../src/database/index.js";

const supabase = getSupabaseClient();

interface VaccineDef {
  code: string;
  name: string;
  description: string;
}

interface DoseDef {
  vaccine_code: string;
  dose_number: number;
  recommended_age_days: number;
  label: string;
}

const VACCINES: VaccineDef[] = [
  { code: "BCG", name: "BCG", description: "Protects against severe tuberculosis" },
  { code: "OPV", name: "Oral Polio Vaccine", description: "Protects against polio" },
  { code: "PENTA", name: "Pentavalent", description: "Protects against Diphtheria, Pertussis, Tetanus, Hepatitis B, and Hib" },
  { code: "PCV", name: "Pneumococcal Conjugate Vaccine", description: "Protects against pneumonia and meningitis" },
  { code: "ROTA", name: "Rotavirus Vaccine", description: "Protects against severe childhood diarrhea" },
  { code: "IPV", name: "Inactivated Polio Vaccine", description: "Injectable polio vaccine" },
  { code: "MCV1", name: "Measles Vaccine (1st dose)", description: "First dose of Measles-containing vaccine" },
  { code: "MCV2", name: "Measles Vaccine (2nd dose)", description: "Second dose to boost lifelong immunity" },
  { code: "YF", name: "Yellow Fever Vaccine", description: "Administered in high-risk/endemic areas" },
];

const DOSES: DoseDef[] = [
  { vaccine_code: "BCG", dose_number: 1, recommended_age_days: 0, label: "At birth" },
  { vaccine_code: "OPV", dose_number: 1, recommended_age_days: 0, label: "At birth (OPV 0)" },
  { vaccine_code: "PENTA", dose_number: 1, recommended_age_days: 42, label: "6 weeks" },
  { vaccine_code: "PCV", dose_number: 1, recommended_age_days: 42, label: "6 weeks" },
  { vaccine_code: "OPV", dose_number: 2, recommended_age_days: 42, label: "6 weeks (OPV 1)" },
  { vaccine_code: "ROTA", dose_number: 1, recommended_age_days: 42, label: "6 weeks" },
  { vaccine_code: "PENTA", dose_number: 2, recommended_age_days: 70, label: "10 weeks" },
  { vaccine_code: "PCV", dose_number: 2, recommended_age_days: 70, label: "10 weeks" },
  { vaccine_code: "OPV", dose_number: 3, recommended_age_days: 70, label: "10 weeks (OPV 2)" },
  { vaccine_code: "ROTA", dose_number: 2, recommended_age_days: 70, label: "10 weeks" },
  { vaccine_code: "PENTA", dose_number: 3, recommended_age_days: 98, label: "14 weeks" },
  { vaccine_code: "PCV", dose_number: 3, recommended_age_days: 98, label: "14 weeks" },
  { vaccine_code: "OPV", dose_number: 4, recommended_age_days: 98, label: "14 weeks (OPV 3)" },
  { vaccine_code: "IPV", dose_number: 1, recommended_age_days: 98, label: "14 weeks" },
  { vaccine_code: "MCV1", dose_number: 1, recommended_age_days: 270, label: "9 months" },
  { vaccine_code: "YF", dose_number: 1, recommended_age_days: 270, label: "9 months" },
  { vaccine_code: "MCV2", dose_number: 2, recommended_age_days: 450, label: "15 months" },
];

async function main() {
  console.log("Seeding Ethiopian EPI schedule...\n");

  console.log("  Clearing existing schedule rules...");
  const { error: deleteError } = await supabase
    .from("immunization_schedule_rules")
    .delete()
    .gte("created_at", "2000-01-01");
  if (deleteError) console.error(`  Clear error: ${deleteError.message}`);
  else console.log("  Existing rules cleared.\n");

  for (const v of VACCINES) {
    const { data: existing } = await supabase
      .from("vaccine_catalog")
      .select("id")
      .eq("code", v.code)
      .maybeSingle();

    if (existing) {
      console.log(`  Vaccine ${v.code} already exists (id=${existing.id}), skipping`);
      continue;
    }

    const { data, error } = await supabase
      .from("vaccine_catalog")
      .insert({ code: v.code, name: v.name, description: v.description })
      .select("id, code")
      .single();

    if (error) {
      console.error(`  Failed to insert vaccine ${v.code}: ${error.message}`);
      continue;
    }

    console.log(`  Created vaccine ${data.code} (id=${data.id})`);
  }

  console.log("\n  Loading vaccine IDs...");

  const { data: vaccines } = await supabase
    .from("vaccine_catalog")
    .select("id, code");

  if (!vaccines) {
    console.error("  No vaccines found");
    return;
  }

  const vaccineMap = new Map(vaccines.map((v) => [v.code, v.id]));

  console.log("\n  Creating schedule rules...");

  for (const d of DOSES) {
    const vaccineId = vaccineMap.get(d.vaccine_code);
    if (!vaccineId) {
      console.error(`  Vaccine ${d.vaccine_code} not found, skipping dose`);
      continue;
    }

    const { data: existing } = await supabase
      .from("immunization_schedule_rules")
      .select("id")
      .eq("vaccine_id", vaccineId)
      .eq("dose_number", d.dose_number)
      .maybeSingle();

    if (existing) {
      console.log(`  Rule ${d.vaccine_code} dose ${d.dose_number} already exists, skipping`);
      continue;
    }

    const { error } = await supabase
      .from("immunization_schedule_rules")
      .insert({
        vaccine_id: vaccineId,
        dose_number: d.dose_number,
        recommended_age_days: d.recommended_age_days,
        minimum_interval_days: 0,
        grace_period_days: 28,
        is_mandatory: true,
        notes: d.label,
      });

    if (error) {
      console.error(`  Failed to insert rule ${d.vaccine_code} dose ${d.dose_number}: ${error.message}`);
      continue;
    }

    console.log(`  Created rule ${d.vaccine_code} dose ${d.dose_number} (${d.label} = ${d.recommended_age_days} days)`);
  }

  console.log("\nDone! Ethiopian EPI schedule seeded successfully.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
