import { describe, expect, it } from "vitest";
import { apiJson, apiStatus, withTestContext } from "./test/helpers.js";
import { seedDatabase } from "./db.js";
import type { Activity, Contact, Deal, Organization } from "../src/types.js";

describe("Phase 1 — record CRUD", () => {
  describe("organizations", () => {
    it("creates, reads, updates and deletes an organization", async () => {
      await withTestContext(async ({ db, baseUrl }) => {
        seedDatabase(db);

        const created = await apiJson<Organization>(baseUrl, "POST", "/organizations", {
          name: "Test Corp",
          website: "https://test.example.com",
          industry: "Widgets",
          notes: "A test org",
        });
        expect(created.id).toBeGreaterThan(0);
        expect(created.name).toBe("Test Corp");

        const found = await apiJson<Organization>(baseUrl, "GET", `/organizations/${created.id}`);
        expect(found.name).toBe("Test Corp");
        expect(found.industry).toBe("Widgets");

        const updated = await apiJson<Organization>(baseUrl, "PUT", `/organizations/${created.id}`, {
          name: "Test Corp 2",
          website: null,
          industry: "Gadgets",
          notes: null,
        });
        expect(updated.name).toBe("Test Corp 2");
        expect(updated.industry).toBe("Gadgets");

        const after = await apiJson<Organization>(baseUrl, "GET", `/organizations/${created.id}`);
        expect(after.name).toBe("Test Corp 2");

        const status = await apiStatus(baseUrl, "DELETE", `/organizations/${created.id}`);
        expect(status).toBe(200);

        const missing = await apiStatus(baseUrl, "GET", `/organizations/${created.id}`);
        expect(missing).toBe(404);
      });
    });

    it("rejects an organization without a name", async () => {
      await withTestContext(async ({ baseUrl }) => {
        const status = await apiStatus(baseUrl, "POST", "/organizations", { industry: "X" });
        expect(status).toBe(400);
      });
    });
  });

  describe("contacts", () => {
    it("creates, reads, updates and deletes a contact", async () => {
      await withTestContext(async ({ db, baseUrl }) => {
        seedDatabase(db);

        const created = await apiJson<Contact>(baseUrl, "POST", "/contacts", {
          first_name: "Jane",
          last_name: "Doe",
          email: "jane@example.com",
          phone: "555-1234",
          job_title: "Manager",
          status: "qualified",
        });
        expect(created.id).toBeGreaterThan(0);
        expect(created.status).toBe("qualified");

        const found = await apiJson<Contact>(baseUrl, "GET", `/contacts/${created.id}`);
        expect(found.email).toBe("jane@example.com");

        const updated = await apiJson<Contact>(baseUrl, "PUT", `/contacts/${created.id}`, {
          first_name: "Jane",
          last_name: "Smith",
          email: "jane.smith@example.com",
          phone: null,
          job_title: "Director",
          organization_id: null,
          status: "customer",
        });
        expect(updated.last_name).toBe("Smith");
        expect(updated.status).toBe("customer");

        const status = await apiStatus(baseUrl, "DELETE", `/contacts/${created.id}`);
        expect(status).toBe(200);

        const missing = await apiStatus(baseUrl, "GET", `/contacts/${created.id}`);
        expect(missing).toBe(404);
      });
    });

    it("rejects an invalid contact status", async () => {
      await withTestContext(async ({ baseUrl }) => {
        const status = await apiStatus(baseUrl, "POST", "/contacts", {
          first_name: "A",
          last_name: "B",
          status: "nonsense",
        });
        expect(status).toBe(400);
      });
    });
  });

  describe("deals", () => {
    it("creates, reads, updates and deletes a deal", async () => {
      await withTestContext(async ({ db, baseUrl }) => {
        seedDatabase(db);

        const created = await apiJson<Deal>(baseUrl, "POST", "/deals", {
          name: "Big deal",
          stage: "proposal",
          value: 50000,
          probability: 60,
          close_date: "2026-12-01",
        });
        expect(created.id).toBeGreaterThan(0);
        expect(created.stage).toBe("proposal");
        expect(created.value).toBe(50000);

        const found = await apiJson<Deal>(baseUrl, "GET", `/deals/${created.id}`);
        expect(found.name).toBe("Big deal");

        const updated = await apiJson<Deal>(baseUrl, "PUT", `/deals/${created.id}`, {
          name: "Big deal v2",
          organization_id: null,
          contact_id: null,
          stage: "negotiation",
          value: 60000,
          probability: 80,
          close_date: "2026-11-01",
        });
        expect(updated.value).toBe(60000);
        expect(updated.stage).toBe("negotiation");

        const status = await apiStatus(baseUrl, "DELETE", `/deals/${created.id}`);
        expect(status).toBe(200);

        const missing = await apiStatus(baseUrl, "GET", `/deals/${created.id}`);
        expect(missing).toBe(404);
      });
    });

    it("rejects an invalid deal stage", async () => {
      await withTestContext(async ({ baseUrl }) => {
        const status = await apiStatus(baseUrl, "POST", "/deals", {
          name: "Bad stage",
          stage: "invented",
          value: 10,
          probability: 10,
        });
        expect(status).toBe(400);
      });
    });
  });

  describe("activities", () => {
    it("creates, reads, updates and deletes an activity", async () => {
      await withTestContext(async ({ db, baseUrl }) => {
        seedDatabase(db);

        const created = await apiJson<Activity>(baseUrl, "POST", "/activities", {
          type: "call",
          description: "Called Jane about the contract",
          due_date: "2026-09-01",
        });
        expect(created.id).toBeGreaterThan(0);
        expect(created.type).toBe("call");
        expect(created.done).toBe(0);

        const found = await apiJson<Activity>(baseUrl, "GET", `/activities/${created.id}`);
        expect(found.description).toContain("Called Jane");

        const updated = await apiJson<Activity>(baseUrl, "PATCH", `/activities/${created.id}`, {
          done: true,
        });
        expect(updated.done).toBe(1);

        const status = await apiStatus(baseUrl, "DELETE", `/activities/${created.id}`);
        expect(status).toBe(200);

        const missing = await apiStatus(baseUrl, "GET", `/activities/${created.id}`);
        expect(missing).toBe(404);
      });
    });

    it("rejects an activity with an invalid type", async () => {
      await withTestContext(async ({ baseUrl }) => {
        const status = await apiStatus(baseUrl, "POST", "/activities", {
          type: "sms",
          description: "nope",
        });
        expect(status).toBe(400);
      });
    });
  });
});
