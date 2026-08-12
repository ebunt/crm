import { Router, type Request, type Response } from "express";
import type { Db } from "./db.js";
import {
  getActivity,
  getContact,
  getDeal,
  getOrganization,
  listActivities,
  listContacts,
  listDeals,
  listOrganizations,
} from "./db.js";
import type {
  ActivityType,
  ContactStatus,
  DashboardData,
  DealStage,
} from "../src/types.js";
import { CONTACT_STATUSES, DEAL_STAGES } from "../src/types.js";

const STAGES: DealStage[] = DEAL_STAGES;

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function optionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function requiredInt(value: unknown, field: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`${field} must be an integer between ${min} and ${max}`);
  }
  return n;
}

function optionalId(value: unknown, field: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`${field} is invalid`);
  }
  return n;
}

function parseActivityInput(body: Record<string, unknown>): {
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  description: string;
  happened_at: string;
  due_date: string | null;
  done: number;
} {
  const type = String(body.type ?? "");
  if (type !== "note" && type !== "call" && type !== "email") {
    throw new Error("type must be note, call or email");
  }
  const description = requireString(body.description, "description");
  const contact_id = optionalId(body.contact_id, "contact_id");
  const deal_id = optionalId(body.deal_id, "deal_id");
  const happened_at =
    typeof body.happened_at === "string" && body.happened_at.trim() !== ""
      ? new Date(body.happened_at).toISOString()
      : new Date().toISOString();
  const due_date = optionalString(body.due_date);
  const done = body.done ? 1 : 0;
  return { type, contact_id, deal_id, description, happened_at, due_date, done };
}

function handleError(res: Response, err: unknown): void {
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(400).json({ error: message });
}

export function createRouter(db: Db): Router {
  const router = Router();

  // Health
  router.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // --- Organizations ---------------------------------------------------------
  router.get("/organizations", (_req: Request, res: Response) => {
    res.json(listOrganizations(db));
  });

  router.get("/organizations/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const org = getOrganization(db, id);
    if (!org) {
      res.status(404).json({ error: "Organization not found" });
      return;
    }
    res.json(org);
  });

  router.post("/organizations", (req: Request, res: Response) => {
    try {
      const name = requireString(req.body.name, "name");
      const website = optionalString(req.body.website);
      const industry = optionalString(req.body.industry);
      const notes = optionalString(req.body.notes);
      const info = db
        .prepare(
          `INSERT INTO organizations (name, website, industry, notes) VALUES (?, ?, ?, ?)`
        )
        .run(name, website, industry, notes);
      res.status(201).json(getOrganization(db, Number(info.lastInsertRowid)));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.put("/organizations/:id", (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const name = requireString(req.body.name, "name");
      const website = optionalString(req.body.website);
      const industry = optionalString(req.body.industry);
      const notes = optionalString(req.body.notes);
      const info = db
        .prepare(
          `UPDATE organizations SET name = ?, website = ?, industry = ?, notes = ? WHERE id = ?`
        )
        .run(name, website, industry, notes, id);
      if (info.changes === 0) {
        res.status(404).json({ error: "Organization not found" });
        return;
      }
      res.json(getOrganization(db, id));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.delete("/organizations/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const info = db.prepare(`DELETE FROM organizations WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Organization not found" });
      return;
    }
    res.json({ ok: true });
  });

  // --- Contacts ---------------------------------------------------------------
  router.get("/contacts", (_req: Request, res: Response) => {
    res.json(listContacts(db));
  });

  router.get("/contacts/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const contact = getContact(db, id);
    if (!contact) {
      res.status(404).json({ error: "Contact not found" });
      return;
    }
    res.json(contact);
  });

  router.post("/contacts", (req: Request, res: Response) => {
    try {
      const first_name = requireString(req.body.first_name, "first_name");
      const last_name = requireString(req.body.last_name, "last_name");
      const email = optionalString(req.body.email);
      const phone = optionalString(req.body.phone);
      const job_title = optionalString(req.body.job_title);
      const organization_id = optionalId(req.body.organization_id, "organization_id");
      const status = String(req.body.status ?? "lead");
      if (!CONTACT_STATUSES.includes(status as ContactStatus)) {
        throw new Error("status must be lead, qualified or customer");
      }
      const info = db
        .prepare(
          `INSERT INTO contacts (first_name, last_name, email, phone, job_title, organization_id, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(first_name, last_name, email, phone, job_title, organization_id, status);
      res.status(201).json(getContact(db, Number(info.lastInsertRowid)));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.put("/contacts/:id", (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const first_name = requireString(req.body.first_name, "first_name");
      const last_name = requireString(req.body.last_name, "last_name");
      const email = optionalString(req.body.email);
      const phone = optionalString(req.body.phone);
      const job_title = optionalString(req.body.job_title);
      const organization_id = optionalId(req.body.organization_id, "organization_id");
      const status = String(req.body.status ?? "lead");
      if (!CONTACT_STATUSES.includes(status as ContactStatus)) {
        throw new Error("status must be lead, qualified or customer");
      }
      const info = db
        .prepare(
          `UPDATE contacts SET first_name = ?, last_name = ?, email = ?, phone = ?,
            job_title = ?, organization_id = ?, status = ? WHERE id = ?`
        )
        .run(
          first_name,
          last_name,
          email,
          phone,
          job_title,
          organization_id,
          status,
          id
        );
      if (info.changes === 0) {
        res.status(404).json({ error: "Contact not found" });
        return;
      }
      res.json(getContact(db, id));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.delete("/contacts/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const info = db.prepare(`DELETE FROM contacts WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Contact not found" });
      return;
    }
    res.json({ ok: true });
  });

  // --- Deals ------------------------------------------------------------------
  router.get("/deals", (_req: Request, res: Response) => {
    res.json(listDeals(db));
  });

  router.get("/deals/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const deal = getDeal(db, id);
    if (!deal) {
      res.status(404).json({ error: "Deal not found" });
      return;
    }
    res.json(deal);
  });

  router.post("/deals", (req: Request, res: Response) => {
    try {
      const name = requireString(req.body.name, "name");
      const organization_id = optionalId(req.body.organization_id, "organization_id");
      const contact_id = optionalId(req.body.contact_id, "contact_id");
      const stage = String(req.body.stage ?? "new");
      if (!STAGES.includes(stage as DealStage)) {
        throw new Error("stage is invalid");
      }
      const value = requiredInt(req.body.value, "value", 0, 1_000_000_000);
      const probability = requiredInt(req.body.probability, "probability", 0, 100);
      const close_date = optionalString(req.body.close_date);
      const info = db
        .prepare(
          `INSERT INTO deals (name, organization_id, contact_id, stage, value, probability, close_date)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(name, organization_id, contact_id, stage, value, probability, close_date);
      res.status(201).json(getDeal(db, Number(info.lastInsertRowid)));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.put("/deals/:id", (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const name = requireString(req.body.name, "name");
      const organization_id = optionalId(req.body.organization_id, "organization_id");
      const contact_id = optionalId(req.body.contact_id, "contact_id");
      const stage = String(req.body.stage ?? "new");
      if (!STAGES.includes(stage as DealStage)) {
        throw new Error("stage is invalid");
      }
      const value = requiredInt(req.body.value, "value", 0, 1_000_000_000);
      const probability = requiredInt(req.body.probability, "probability", 0, 100);
      const close_date = optionalString(req.body.close_date);
      const info = db
        .prepare(
          `UPDATE deals SET name = ?, organization_id = ?, contact_id = ?, stage = ?, value = ?,
            probability = ?, close_date = ? WHERE id = ?`
        )
        .run(
          name,
          organization_id,
          contact_id,
          stage,
          value,
          probability,
          close_date,
          id
        );
      if (info.changes === 0) {
        res.status(404).json({ error: "Deal not found" });
        return;
      }
      res.json(getDeal(db, id));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.patch("/deals/:id/stage", (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const stage = String(req.body.stage ?? "");
      if (!STAGES.includes(stage as DealStage)) {
        throw new Error("stage is invalid");
      }
      const info = db.prepare(`UPDATE deals SET stage = ? WHERE id = ?`).run(stage, id);
      if (info.changes === 0) {
        res.status(404).json({ error: "Deal not found" });
        return;
      }
      res.json(getDeal(db, id));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.delete("/deals/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const info = db.prepare(`DELETE FROM deals WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Deal not found" });
      return;
    }
    res.json({ ok: true });
  });

  // --- Activities -------------------------------------------------------------
  router.get("/activities", (_req: Request, res: Response) => {
    res.json(listActivities(db));
  });

  router.get("/activities/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const activity = getActivity(db, id);
    if (!activity) {
      res.status(404).json({ error: "Activity not found" });
      return;
    }
    res.json(activity);
  });

  router.post("/activities", (req: Request, res: Response) => {
    try {
      const input = parseActivityInput(req.body ?? {});
      const info = db
        .prepare(
          `INSERT INTO activities (type, contact_id, deal_id, description, happened_at, due_date, done)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.type,
          input.contact_id,
          input.deal_id,
          input.description,
          input.happened_at,
          input.due_date,
          input.done
        );
      res.status(201).json(getActivity(db, Number(info.lastInsertRowid)));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.patch("/activities/:id", (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const existing = getActivity(db, id);
      if (!existing) {
        res.status(404).json({ error: "Activity not found" });
        return;
      }
      const done = req.body.done !== undefined ? (req.body.done ? 1 : 0) : existing.done;
      const due_date =
        req.body.due_date !== undefined ? optionalString(req.body.due_date) : existing.due_date;
      const description =
        req.body.description !== undefined
          ? requireString(req.body.description, "description")
          : existing.description;
      db.prepare(
        `UPDATE activities SET done = ?, due_date = ?, description = ? WHERE id = ?`
      ).run(done, due_date, description, id);
      res.json(getActivity(db, id));
    } catch (err) {
      handleError(res, err);
    }
  });

  router.delete("/activities/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const info = db.prepare(`DELETE FROM activities WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Activity not found" });
      return;
    }
    res.json({ ok: true });
  });

  // --- Dashboard --------------------------------------------------------------
  router.get("/dashboard", (_req: Request, res: Response) => {
    const deals = listDeals(db);
    const wonDeals = deals.filter((d) => d.stage === "won");
    const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");

    const byMonth = new Map<string, { count: number; value: number }>();
    for (const d of wonDeals) {
      if (!d.close_date) continue;
      const month = d.close_date.slice(0, 7);
      const entry = byMonth.get(month) ?? { count: 0, value: 0 };
      entry.count += 1;
      entry.value += d.value;
      byMonth.set(month, entry);
    }

    const months = [...byMonth.keys()].sort();
    const dealsWonPerMonth = months.map((m) => ({ month: m, count: byMonth.get(m)!.count }));
    const revenuePerMonth = months.map((m) => ({ month: m, value: byMonth.get(m)!.value }));

    const pipeline = STAGES.map((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage);
      const value = stageDeals.reduce((sum, d) => sum + d.value, 0);
      const expectedRevenue = stageDeals.reduce(
        (sum, d) => sum + Math.round((d.value * d.probability) / 100),
        0
      );
      return { stage, count: stageDeals.length, value, expectedRevenue };
    });

    const activities = listActivities(db);
    const today = new Date().toISOString().slice(0, 10);
    const tasks = activities
      .filter((a) => a.due_date)
      .map((a) => ({ ...a, overdue: a.due_date! < today && !a.done }))
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.due_date!.localeCompare(b.due_date!);
      });

    const result: DashboardData = {
      dealsWonPerMonth,
      revenuePerMonth,
      pipeline,
      totalWonValue: wonDeals.reduce((sum, d) => sum + d.value, 0),
      totalOpenValue: openDeals.reduce((sum, d) => sum + d.value, 0),
      totalExpectedValue: openDeals.reduce(
        (sum, d) => sum + Math.round((d.value * d.probability) / 100),
        0
      ),
      recentActivity: activities.slice(0, 12),
      tasks: tasks,
    };
    res.json(result);
  });

  return router;
}
