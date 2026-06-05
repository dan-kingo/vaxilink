import app from "../../src/app.js";

const PORT = 5997;

async function run() {
  const server = app.listen(PORT);

  try {
    // Test 1: no auth header -> 401
    const res1 = await fetch(`http://localhost:${PORT}/profiles/me`);
    const json1 = await res1.json();
    if (res1.status !== 401 || json1?.success !== false) {
      console.error("FAIL: no auth header should return 401", res1.status, json1);
      process.exit(2);
    }
    console.log("PASS: no auth header -> 401");

    // Test 2: invalid token -> 401
    const res2 = await fetch(`http://localhost:${PORT}/profiles/me`, {
      headers: { Authorization: "Bearer invalid-token" },
    });
    const json2 = await res2.json();
    if (res2.status !== 401 || json2?.success !== false) {
      console.error("FAIL: invalid token should return 401", res2.status, json2);
      process.exit(2);
    }
    console.log("PASS: invalid token -> 401");

    // Test 3: /profiles/ list requires auth -> 401
    const res3 = await fetch(`http://localhost:${PORT}/profiles/`, {
      headers: { Authorization: "Bearer invalid-token" },
    });
    const json3 = await res3.json();
    if (res3.status !== 401 || json3?.success !== false) {
      console.error("FAIL: invalid token on list should return 401", res3.status, json3);
      process.exit(2);
    }
    console.log("PASS: invalid token on list -> 401");

    server.close();
    process.exit(0);
  } catch (error) {
    console.error("Auth middleware smoke test error", error);
    server.close();
    process.exit(1);
  }
}

run();
