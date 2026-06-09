import "reflect-metadata";
import { logger } from "@/shared/helpers/logger";
import { auditMiddleware } from "@/shared/infra/http/middlewares/audit.middleware";
import { correlationMiddleware } from "@/shared/infra/http/middlewares/correlation.middleware";
import {
  errorMiddleware,
  notFoundMiddleware,
} from "@/shared/infra/http/middlewares/error.middleware";
import { metricsMiddleware } from "@/shared/infra/http/middlewares/metrics.middleware";
import { router } from "@/shared/infra/http/routes";
import { BullMQProvider } from "@/shared/infra/events/implementations/BullMQProvider";
import { appDataSource } from "@/shared/infra/database/typeorm";

import cors from "cors";
import "dotenv/config";
import express from "express";
import { pinoHttp } from "pino-http";

// ── Express app ────────────────────────────────────────────────────────────────

const app = express();

const corsOptions = {
  origin: process.env["CORS_ORIGINS"]?.split(",") ?? ["*"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Correlation-Id",
    "Idempotency-Key",
  ],
  exposedHeaders: ["X-Correlation-Id"],
  credentials: true,
};
app.use(cors(corsOptions));
app.use(correlationMiddleware);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
          correlationId: req.headers?.["x-correlation-id"],
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
    customLogLevel(_req, res, err) {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
  }),
);

app.use(auditMiddleware);
app.use("/api", router);

app.use(metricsMiddleware);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

// ── Startup ────────────────────────────────────────────────────────────────────

const port = process.env.PORT ?? 3001;
const queueProvider = new BullMQProvider();

async function start() {
  try {
    // Suppress pg@8.x + TypeORM synchronize: true deprecation (cosmetic, not a bug)
    const _origEmitWarning = process.emitWarning.bind(process);
    (process as NodeJS.Process).emitWarning = (
      w: string | Error,
      ...args: unknown[]
    ) => {
      const msg = w instanceof Error ? w.message : String(w);
      if (msg.includes("client.query()") && msg.includes("pg@9.0")) return;
      return (_origEmitWarning as Function)(w, ...args);
    };

    await appDataSource
      .initialize()
      .then(() => logger.info("✅ Connected to the database"))
      .catch((err) => {
        logger.warn(
          { err },
          "Database connection failed — starting without database",
        );
      });

    await queueProvider.connect();

    const server = app.listen(port, () => {
      logger.info({ port, status: "Hospital Management API listening" });
    });

    const shutdown = async (signal: string) => {
      logger.info({ signal }, "Shutdown signal received");
      server.close(async () => {
        await queueProvider.close();
        logger.info("Graceful shutdown complete");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("uncaughtException", (err) => {
      logger.fatal({ err }, "Uncaught exception");
      process.exit(1);
    });
    process.on("unhandledRejection", (reason) => {
      logger.fatal({ reason }, "Unhandled promise rejection");
      process.exit(1);
    });
  } catch (err) {
    logger.fatal({ err }, "Fatal startup error");
    process.exit(1);
  }
}

start();
