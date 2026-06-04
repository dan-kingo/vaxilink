import express from "express";
import helmet from "helmet";
import compression from "compression";

import logger from "./middlewares/logger.js";
import corsMiddleware from "./middlewares/cors.js";
import errorHandler from "./middlewares/errorHandler.js";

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

// Basic health check
app.get("/health", (_req, res) =>
  res.json({ status: "ok", message: "Vaxilink backend is running" }),
);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Not Found" });
});

// Error handler
app.use(errorHandler);

export default app;
