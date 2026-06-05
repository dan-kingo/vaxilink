import app from "../../src/app.js";

const PORT = 5998;

async function run() {
  const server = app.listen(PORT);

  try {
    const response = await fetch(`http://localhost:${PORT}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const json = await response.json();
    // eslint-disable-next-line no-console
    console.log("/auth/register validation response:", json);

    if (response.status !== 400 || json?.success !== false) {
      // eslint-disable-next-line no-console
      console.error("Auth validation smoke test failed", response.status, json);
      process.exit(2);
    }

    server.close();
    process.exit(0);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Auth smoke test error", error);
    server.close();
    process.exit(1);
  }
}

run();
