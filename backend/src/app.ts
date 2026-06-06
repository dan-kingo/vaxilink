import express from "express";
import helmet from "helmet";
import compression from "compression";
import swaggerUi from "swagger-ui-express";
import yaml from "js-yaml";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { corsMiddleware, errorHandler, logger } from "./middlewares/index.js";
import config from "./config/index.js";
import { sendSuccess } from "./utils/response.js";
import { authRouter, locationsRouter, profileRouter, householdsRouter, caregiversRouter, hewsRouter, clinicsRouter, vaccinesRouter, schedulesRouter, childrenRouter, childVaccineRecordsRouter, remindersRouter, followUpsRouter, notificationsRouter, syncRouter, analyticsRouter, educationalContentRouter, feedbackRouter, homeVisitsRouter, immunizationCardRouter } from "./modules/index.js";
import sseRouter from "./events/sse.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const swaggerDocument = yaml.load(
  fs.readFileSync(path.join(__dirname, "../docs/openapi.yaml"), "utf8"),
) as Record<string, unknown>;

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
app.use("/profiles", profileRouter);
app.use("/households", householdsRouter);
app.use("/caregivers", caregiversRouter);
app.use("/hews", hewsRouter);
app.use("/clinics", clinicsRouter);
app.use("/vaccines", vaccinesRouter);
app.use("/schedules", schedulesRouter);
app.use("/children", childrenRouter);
app.use("/children/:childId/vaccine-records", childVaccineRecordsRouter);
app.use("/reminders", remindersRouter);
app.use("/follow-ups", followUpsRouter);
app.use("/notifications", notificationsRouter);
app.use("/sync", syncRouter);
app.use("/analytics", analyticsRouter);
app.use("/events", sseRouter);
app.use("/educational-content", educationalContentRouter);
app.use("/feedback", feedbackRouter);
app.use("/home-visits", homeVisitsRouter);
app.use("/immunization-card", immunizationCardRouter);

// Swagger spec JSON (before UI middleware to avoid capture)
app.get("/api-docs/swagger.json", (_req, res) => res.json(swaggerDocument));

// Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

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
