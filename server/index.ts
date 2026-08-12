import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import express from "express";
import { openDatabase, seedDatabase } from "./db.js";
import { createRouter } from "./routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT ?? 4910);
const DB_PATH =
  process.env.DB_PATH ?? path.join(__dirname, "..", "data", "crm.sqlite");

function resolveDataDir(dbPath: string): void {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

resolveDataDir(DB_PATH);
const db = openDatabase(DB_PATH);
seedDatabase(db);

const app = express();
app.use(express.json());

app.use("/api", createRouter(db));

const distDir = path.join(__dirname, "..", "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Personal CRM server listening on http://localhost:${PORT}`);
});
