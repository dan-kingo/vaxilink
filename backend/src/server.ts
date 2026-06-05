import app from "./app.js";
import { initStorageBucket } from "./services/storage.js";

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  await initStorageBucket();
  // eslint-disable-next-line no-console
  console.log(`Server listening on port ${PORT}`);
});
