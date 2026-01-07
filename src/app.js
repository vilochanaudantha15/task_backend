// app.js
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import cors from "cors";
import dotenv from "dotenv";

import { checkConnection, pool } from "./config/db.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import branchRoutes from "./routes/branchRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ======================
// UPLOADS DIRECTORY
// ======================
const uploadDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ======================
// MIDDLEWARE
// ======================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ CORS CONFIG (Vite frontend → 5173)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
  })
);

// Handle preflight requests
app.options("*", cors());

// ======================
// STATIC FILES
// ======================
app.use("/uploads", express.static(uploadDir));

// ======================
// ROUTES
// ======================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/tasks", taskRoutes);

// ======================
// HEALTH CHECK
// ======================
app.get("/api/health", async (req, res) => {
  try {
    const [dbResult] = await pool.query('SELECT 1 as connected');
    
    res.json({
      status: "ok",
      database: dbResult[0] ? "connected" : "disconnected",
      uploads: {
        directory: uploadDir,
        exists: fs.existsSync(uploadDir),
        files: fs.readdirSync(uploadDir).slice(0, 5),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Database connection failed",
      error: error.message
    });
  }
});

// ======================
// 404 HANDLER
// ======================
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// ======================
// ERROR HANDLER
// ======================
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err);
  res.status(500).json({
    success: false,
    message: err.message,
  });
});

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await checkConnection();
    console.log("✅ Database connected");
    console.log("📁 Uploads directory:", uploadDir);

    app.listen(PORT, () => {
      console.log(`🚀 API running on http://localhost:${PORT}`);
      console.log(`📊 Available endpoints:`);
      console.log(`   GET  http://localhost:${PORT}/api/health`);
      console.log(`   POST http://localhost:${PORT}/api/auth/login`);
      console.log(`   POST http://localhost:${PORT}/api/auth/register`);
      console.log(`   GET  http://localhost:${PORT}/api/branches`);
      console.log(`   GET  http://localhost:${PORT}/api/tasks`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();