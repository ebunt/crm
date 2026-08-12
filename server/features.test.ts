import { describe, expect, it } from "vitest";
import { apiJson, withTestContext } from "./test/helpers.js";
import { filterContacts, filterDeals, filterOrganizations } from "../src/search.js";
import { seedDatabase } from "./db.js";
import type { Activity, Contact, Deal } from "../src/types.js";

const org = {
  id: 1,
  name: "Northwind Traders",
  website: "https://northwind.example.com",
  industry: "Wholesale Food & Beverage",
  notes: null,
  created_at: "",
};

const contact = {
  id: 1,
  first_name: "Anna",
  last_name: "Kowalski",
  email: "anna@northwind.example.com",
  phone: "+1 555-0101",
  job_title: "VP of Procurement",
  organization_id: 1,
  status: "customer",
  created_at: "",
  organization_name: "Northwind Traders",
};

const deal = {
  id: 1,
  name: "Northwind annual supply contract",
  organization_id: 1,
  contact_id: 1,
  stage: "negotiation",
  value: 75000,
  probability: 75,
  close_date: "2026-09-01",
  created_at: "",
  organization_name: "Northwind Traders",
  contact_name: "Anna Kowalski",
};

describe("Phase 2 — search behavior", () => {
  it("filters organizations by name, industry or website", () => {
    const list = [
      org,
      { ...org, id: 2, name: "Acme Corporation", industry: "Manufacturing" },
      { ...org, id: 3, name: "Globex Industries", website: "https://globex.example.com" },
    ];
    expect(filterOrganizations(list, "acme").map((o) => o.id)).toEqual([2]);
    expect(filterOrganizations(list, "wholesale").map((o) => o.id)).toEqual([1]);
    expect(filterOrganizations(list, "globex.example.com").map((o) => o.id)).toEqual([3]);
    expect(filterOrganizations(list, "zzz")).toEqual([]);
    expect(filterOrganizations(list, "")).toHaveLength(3);
  });

  it("filters contacts by name and email, and by status", () => {
    const list = [
      contact,
      {
        ...contact,
        id: 2,
        first_name: "Sofia",
        last_name: "Ramirez",
        email: "sofia.ramirez@acme.example.com",
        status: "qualified",
        organization_name: "Acme Corporation",
      },
      { ...contact, id: 3, first_name: "Liam", last_name: "Nguyen", status: "lead" },
    ];
    expect(filterContacts(list, "anna kowalski", "").map((c) => c.id)).toEqual([1]);
    expect(filterContacts(list, "sofia.ramirez@acme", "").map((c) => c.id)).toEqual([2]);
    expect(filterContacts(list, "", "lead").map((c) => c.id)).toEqual([3]);
    expect(filterContacts(list, "ramirez", "customer")).toEqual([]);
  });

  it("filters deals by name, organization or contact, and by stage", () => {
    const list = [
      deal,
      { ...deal, id: 2, name: "Acme production line software", stage: "won" },
    ];
    expect(filterDeals(list, "acme", "").map((d) => d.id)).toEqual([2]);
    expect(filterDeals(list, "northwind", "").map((d) => d.id)).toEqual([1]);
    expect(filterDeals(list, "kowalski", "").map((d) => d.id)).toEqual([1]);
    expect(filterDeals(list, "", "won").map((d) => d.id)).toEqual([2]);
    expect(filterDeals(list, "production", "negotiation")).toEqual([]);
  });
});

describe("Phase 3 — changing a deal's stage", () => {
  it("moves a deal to Won and Lost via the stage endpoint", async () => {
    await withTestContext(async ({ db, baseUrl }) => {
      seedDatabase(db);
      const deals = await apiJson<Deal[]>(baseUrl, "GET", "/deals");
      const deal = deals.find((d) => d.name === "Acme production line software")!;
      expect(deal.stage).toBe("proposal");

      const won = await apiJson<Deal>(baseUrl, "PATCH", `/deals/${deal.id}/stage`, {
        stage: "won",
      });
      expect(won.stage).toBe("won");

      const stillWon = await apiJson<Deal>(baseUrl, "GET", `/deals/${deal.id}`);
      expect(stillWon.stage).toBe("won");

      const lost = await apiJson<Deal>(baseUrl, "PATCH", `/deals/${deal.id}/stage`, {
        stage: "lost",
      });
      expect(lost.stage).toBe("lost");

      const stillLost = await apiJson<Deal>(baseUrl, "GET", `/deals/${deal.id}`);
      expect(stillLost.stage).toBe("lost");
    });
  });

  it("rejects an invalid stage change", async () => {
    await withTestContext(async ({ db, baseUrl }) => {
      seedDatabase(db);
      const deals = await apiJson<Deal[]>(baseUrl, "GET", "/deals");
      const deal = deals[0];
      const res = await fetch(`${baseUrl}/deals/${deal.id}/stage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "bogus" }),
      });
      expect(res.status).toBe(400);
    });
  });
});

describe("Phase 4 — activities and tasks", () => {
  it("adds activities linked to a contact and a deal", async () => {
    await withTestContext(async ({ db, baseUrl }) => {
      seedDatabase(db);
      const contacts = await apiJson<Contact[]>(baseUrl, "GET", "/contacts");
      const deals = await apiJson<Deal[]>(baseUrl, "GET", "/deals");
      const contact = contacts[0];
      const deal = deals[0];

      const created = await apiJson<Activity>(baseUrl, "POST", "/activities", {
        type: "note",
        contact_id: contact.id,
        deal_id: deal.id,
        description: "Spoke with the buyer about the renewal.",
      });
      expect(created.contact_id).toBe(contact.id);
      expect(created.deal_id).toBe(deal.id);

      const all = await apiJson<Activity[]>(baseUrl, "GET", "/activities");
      expect(all[0].id).toBe(created.id);
    });
  });

  it("toggles task completion and it persists", async () => {
    await withTestContext(async ({ db, baseUrl }) => {
      seedDatabase(db);
      const created = await apiJson<Activity>(baseUrl, "POST", "/activities", {
        type: "call",
        description: "Follow up on the quote",
        due_date: "2026-09-01",
      });
      expect(created.done).toBe(0);

      const done = await apiJson<Activity>(baseUrl, "PATCH", `/activities/${created.id}`, {
        done: true,
      });
      expect(done.done).toBe(1);

      const afterRefresh = await apiJson<Activity>(baseUrl, "GET", `/activities/${created.id}`);
      expect(afterRefresh.done).toBe(1);

      const undone = await apiJson<Activity>(baseUrl, "PATCH", `/activities/${created.id}`, {
        done: false,
      });
      expect(undone.done).toBe(0);
    });
  });

  it("requires a description when adding an activity", async () => {
    await withTestContext(async ({ baseUrl }) => {
      const res = await fetch(`${baseUrl}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "note" }),
      });
      expect(res.status).toBe(400);
    });
  });
});