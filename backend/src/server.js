import cors from "cors";
import express from "express";

import { env } from "./config/env.js";
import acknowledgmentsRoutes from "./routes/acknowledgments.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import announcementsRoutes from "./routes/announcements.routes.js";
import documentsRoutes from "./routes/documents.routes.js";
import rolesRoutes from "./routes/roles.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "Backend is running"
  });
});

app.use("/api/announcements", announcementsRoutes);
app.use("/api/documents", documentsRoutes);
app.use("/api/acknowledgments", acknowledgmentsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/roles", rolesRoutes);

app.listen(env.PORT, () => {
  console.log(`Backend server running on port ${env.PORT}`);
});
