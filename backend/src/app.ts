import express from "express";
import helmet from "helmet";
import compression from "compression";

import { corsMiddleware, errorHandler, logger } from "./middlewares/index.js";
import config from "./config/index.js";
import { sendSuccess } from "./utils/response.js";
import { authRouter, locationsRouter } from "./modules/index.js";

const app = express();

// Security headers
app.use(helmet());

// CORS - allow credentials and reflect origin
app.use(corsMiddleware);

// Logging
app.use(logger);

// JSON parser
app.use(express.json({ limit: "10mb" }));

// Response compression
app.use(compression());

// Feature routes
app.use("/auth", authRouter);
app.use("/locations", locationsRouter);

// Basic health check
app.get("/health", (_req, res) =>
  sendSuccess(res, {
    status: "ok",
    message: "Vaxilink backend is running",
    env: config.env,
  }),
);

// Basic metrics (lightweight)
app.get("/metrics", (_req, res) => {
  const mem = process.memoryUsage();
  sendSuccess(res, {
    uptime_seconds: process.uptime(),
    rss: mem.rss,
    heapTotal: mem.heapTotal,
    heapUsed: mem.heapUsed,
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Not Found" });
});

// Error handler
app.use(errorHandler);

export default app;
