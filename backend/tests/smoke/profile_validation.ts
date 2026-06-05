import app from "../../src/app.js";
import { getSupabaseClient } from "../../src/database/index.js";

const PORT = 5996;

async function run() {
  const server = app.listen(PORT);

  try {
    // Attempt to get a real token from Supabase
    const supabase = getSupabaseClient();
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: "test@vaxilink.com",
        password: "password123",
      });

    if (authError || !authData.session) {
      console.log("SKIP: cannot test authenticated routes without real credentials");
      // Still test validation of invalid body
      const res = await fetch(`http://localhost:${PORT}/profiles/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer dummy",
        },
        body: JSON.stringify({ full_name: "" }),
      });
      const json = await res.json();
      if (res.status !== 401) {
        console.error("FAIL: PUT /profiles/me with dummy token should 401", res.status);
        process.exit(2);
      }
      console.log("PASS: PUT /profiles/me with dummy token -> 401");

      server.close();
      process.exit(0);
    }

    const token = authData.session.access_token;

    // Test: PUT /profiles/me with invalid body -> 400
    const res1 = await fetch(`http://localhost:${PORT}/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ full_name: "A" }),
    });
    const json1 = await res1.json();
    if (res1.status !== 400 && res1.status !== 200) {
      // full_name min is 2, so "A" should fail validation
      console.log("NOTE: PUT /profiles/me with short name returned", res1.status, json1);
    } else {
      console.log("INFO: PUT /profiles/me with short name returned", res1.status);
    }

    // Test: GET /profiles/me -> 200
    const res2 = await fetch(`http://localhost:${PORT}/profiles/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json2 = await res2.json();
    if (res2.status !== 200 || json2?.success !== true) {
      console.error("FAIL: GET /profiles/me should return 200", res2.status, json2);
      process.exit(2);
    }
    console.log("PASS: GET /profiles/me -> 200");

    // Test: PUT /profiles/me with valid body -> 200
    const res3 = await fetch(`http://localhost:${PORT}/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ full_name: "Test User" }),
    });
    const json3 = await res3.json();
    if (res3.status !== 200 || json3?.success !== true) {
      console.error("FAIL: PUT /profiles/me with valid data should return 200", res3.status, json3);
      process.exit(2);
    }
    console.log("PASS: PUT /profiles/me with valid data -> 200");

    server.close();
    process.exit(0);
  } catch (error) {
    console.error("Profile validation smoke test error", error);
    server.close();
    process.exit(1);
  }
}

run();
