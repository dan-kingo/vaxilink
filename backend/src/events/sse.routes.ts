import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { addClient } from "./sseManager.js";
import { sseQuerySchema } from "../modules/analytics/schema/analytics.schema.js";

const router = Router();

router.get("/", authenticate, (req, res) => {
  const { channels } = sseQuerySchema.parse(req.query);

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  res.write(`event: connected\ndata: ${JSON.stringify({ channels })}\n\n`);

  addClient(res, channels);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: keepalive\n\n`);
    } catch {
      clearInterval(keepAlive);
    }
  }, 30_000);

  req.on("close", () => {
    clearInterval(keepAlive);
  });
});

export default router;
