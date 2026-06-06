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
import { authRouter, locationsRouter, profileRouter, householdsRouter, caregiversRouter, hewsRouter } from "./modules/index.js";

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

// Swagger spec JSON
app.get("/api-docs/swagger.json", (_req, res) => res.json(swaggerDocument));

// Swagger UI
const swaggerUiServe = swaggerUi.serve;
app.use(
  "/api-docs",
  swaggerUiServe[0]!,
  (_req, res, next) => {
    if (_req.url === "/swagger-initializer.js") {
      return res.type("js").send(`
window.onload = function() {
  window.ui = SwaggerUIBundle({
    url: "/api-docs/swagger.json",
    dom_id: '#swagger-ui',
    deepLinking: true,
    presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
    plugins: [SwaggerUIBundle.plugins.DownloadUrl],
    layout: "StandaloneLayout"
  });
};
`);
    }
    return next();
  },
  swaggerUiServe[1]!,
  swaggerUi.setup(swaggerDocument),
);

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
