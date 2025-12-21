import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

import { checkConnection, pool } from "./config/db.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import branchRoutes from "./routes/branchRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

/**
 * 📁 uploads directory
 * (served by Express OR directly by Nginx)
 */
const uploadDir = path.join(__dirname, "..", "uploads");

// Ensure uploads folder exists
if (!fs.existsSync(uploadDir)) {
  throw new Error(`❌ Uploads directory does not exist: ${uploadDir}`);
}

/* ======================
   MIDDLEWARE
====================== */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ======================
   STATIC FILES
====================== */
// If Nginx serves uploads directly, you can remove this
app.use("/uploads", express.static(uploadDir));

/* ======================
   API ROUTES
====================== */
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/dashboard", dashboardRoutes);

/* ======================
   DEBUG / UTILS
====================== */

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uploads: {
      directory: uploadDir,
      exists: fs.existsSync(uploadDir),
      files: fs.readdirSync(uploadDir).slice(0, 5)
    }
  });
});

// List uploads
app.get("/api/uploads/list", (req, res) => {
  try {
    const files = fs.readdirSync(uploadDir).map(file => {
      const stats = fs.statSync(path.join(uploadDir, file));

      return {
        name: file,
        url: `/uploads/${file}`,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      };
    });

    res.json({ success: true, files });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to read uploads directory",
      error: err.message
    });
  }
});

// Fix missing images (DB vs filesystem)
app.get("/api/fix-images", async (req, res) => {
  try {
    const [items] = await pool.query(`
      SELECT i.id, i.item_name, img.image_path
      FROM items i
      LEFT JOIN item_images img ON i.id = img.item_id
      WHERE img.image_path IS NOT NULL
      LIMIT 50
    `);

    const results = items.map(item => {
      const filename = path.basename(item.image_path);
      const filePath = path.join(uploadDir, filename);

      return {
        item_id: item.id,
        item_name: item.item_name,
        image_path: item.image_path,
        exists: fs.existsSync(filePath),
        url: `/uploads/${filename}`
      };
    });

    res.json({
      success: true,
      total: results.length,
      missing: results.filter(i => !i.exists).length,
      images: results
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Error checking images",
      error: err.message
    });
  }
});

/* ======================
   404 HANDLER
====================== */
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

/* ======================
   ERROR HANDLER
====================== */
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err);
  res.status(500).json({
    success: false,
    message: err.message
  });
});

/* ======================
   START SERVER
====================== */
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await checkConnection();
    console.log("✅ Database connected");
    console.log("📁 Uploads directory:", uploadDir);

    app.listen(PORT, () => {
      console.log(`🚀 API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();
