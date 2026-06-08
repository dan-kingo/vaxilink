import { getSupabaseClient } from "../src/database/index.js";

const supabase = getSupabaseClient();

async function main() {
  const email = "admin@vaxilink.com";
  const password = "Admin@123456";
  const fullName = "System Admin";

  console.log(`Creating admin user: ${email}\n`);

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .maybeSingle();

  if (existingProfile) {
    console.log("Admin already exists, skipping.");
    return;
  }

  const { data: region } = await supabase.from("regions").select("id").limit(1).single();
  const { data: zone } = await supabase.from("zones").select("id").limit(1).single();
  const { data: woreda } = await supabase.from("woredas").select("id").limit(1).single();
  const { data: kebele } = await supabase.from("kebeles").select("id").limit(1).single();

  if (!region || !zone || !woreda || !kebele) {
    console.error("Geography data not found. Run region/zone/woreda/kebele seeds first.");
    process.exit(1);
  }

  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "admin" },
  });

  if (authError) {
    console.error("Failed to create auth user:", authError.message);
    process.exit(1);
  }

  console.log(`Auth user created: ${authUser.user.id}`);

  const { error: profileError } = await supabase.from("profiles").insert({
    id: authUser.user.id,
    role: "admin",
    full_name: fullName,
    phone: null,
    avatar_url: null,
    region_id: region.id,
    zone_id: zone.id,
    woreda_id: woreda.id,
    kebele_id: kebele.id,
    is_active: true,
  });

  if (profileError) {
    console.error("Failed to create profile:", profileError.message);
    await supabase.auth.admin.deleteUser(authUser.user.id);
    process.exit(1);
  }

  console.log("Profile created.");
  console.log(`\nAdmin ready — sign in at /api/auth/login with:`);
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
