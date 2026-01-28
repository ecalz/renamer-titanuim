// server/_core/index.ts
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import cors from "cors";

import { appRouter } from "../routers.ts";
import { createContext } from "./context.ts";
import { serveStatic, setupVite } from "./vite.ts";

async function startServer() {
  const app = express();
  const server = createServer(app);
  
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "100mb" })); //
  app.use(express.urlencoded({ limit: "100mb", extended: true }));

  app.use("/api/trpc", createExpressMiddleware({ 
    router: appRouter,
    createContext 
  }));

  await setupVite(app, server);

  server.listen(3000, "0.0.0.0", () => {
    console.log(`Server running on port 3000`);
  });
}

startServer().catch(console.error);