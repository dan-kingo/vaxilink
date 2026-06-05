import app from "../../src/app.js";

const PORT = 5999;

async function run() {
  const server = app.listen(PORT);
  try {
    const res = await fetch(`http://localhost:${PORT}/health`);
    const json = await res.json();
    // eslint-disable-next-line no-console
    console.log("/health response:", json);
    const ok = res.status === 200 && json?.success === true;
    if (!ok) {
      // eslint-disable-next-line no-console
      console.error("Health check failed", res.status, json);
      process.exit(2);
    }
    // success
    server.close();
    process.exit(0);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Smoke test error", err);
    server.close();
    process.exit(1);
  }
}

run();
