import type { Server } from "node:http";
import express from "express";
import { openDatabase, type Db } from "../db.js";
import { createRouter } from "../routes.js";

export interface TestContext {
  db: Db;
  app: express.Express;
  server: Server;
  baseUrl: string;
}

export function createTestApp(): TestContext {
  const db = openDatabase(":memory:");
  const app = express();
  app.use(express.json());
  app.use("/api", createRouter(db));

  let server: Server;
  let baseUrl = "";

  return {
    db,
    app,
    get server() {
      return server!;
    },
    get baseUrl() {
      return baseUrl;
    },
  };
}

export async function listen(app: express.Express): Promise<{ server: Server; baseUrl: string }> {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  return { server, baseUrl: `http://127.0.0.1:${port}/api` };
}

export async function withTestContext<T>(
  fn: (ctx: TestContext) => Promise<T>
): Promise<T> {
  const ctx = createTestApp();
  const { server, baseUrl } = await listen(ctx.app);
  const fullCtx: TestContext = { ...ctx, server, baseUrl };
  try {
    return await fn(fullCtx);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    ctx.db.close();
  }
}

export async function apiJson<T = unknown>(
  baseUrl: string,
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text === "" ? null : JSON.parse(text);
  return data as T;
}

export async function apiStatus(
  baseUrl: string,
  method: string,
  path: string,
  body?: unknown
): Promise<number> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return res.status;
}
