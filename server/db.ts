import Database from "better-sqlite3";
import type {
  Activity,
  ActivityType,
  Contact,
  ContactStatus,
  Deal,
  DealStage,
  OrganizationWithDetails,
} from "../src/types.js";

export type Db = Database.Database;

export function openDatabase(path: string): Db {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  createSchema(db);
  return db;
}

export function createSchema(db: Db): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      website TEXT,
      industry TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      job_title TEXT,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'lead' CHECK (status IN ('lead','qualified','customer')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
      contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
      stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new','qualified','proposal','negotiation','won','lost')),
      value INTEGER NOT NULL DEFAULT 0,
      probability INTEGER NOT NULL DEFAULT 0 CHECK (probability BETWEEN 0 AND 100),
      close_date TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('note','call','email')),
      contact_id INTEGER REFERENCES contacts(id) ON DELETE CASCADE,
      deal_id INTEGER REFERENCES deals(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      happened_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      due_date TEXT,
      done INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_contacts_org ON contacts(organization_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
    CREATE INDEX IF NOT EXISTS idx_deals_org ON deals(organization_id);
    CREATE INDEX IF NOT EXISTS idx_deals_contact ON deals(contact_id);
    CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage);
    CREATE INDEX IF NOT EXISTS idx_activities_contact ON activities(contact_id);
    CREATE INDEX IF NOT EXISTS idx_activities_deal ON activities(deal_id);
    CREATE INDEX IF NOT EXISTS idx_activities_due ON activities(due_date);
  `);
}

export function isSeeded(db: Db): boolean {
  const row = db.prepare("SELECT COUNT(*) AS c FROM organizations").get() as {
    c: number;
  };
  return row.c > 0;
}

export function seedDatabase(db: Db): void {
  if (isSeeded(db)) return;

  const orgInsert = db.prepare(
    `INSERT INTO organizations (name, website, industry, notes) VALUES (@name, @website, @industry, @notes)`
  );
  const contactInsert = db.prepare(
    `INSERT INTO contacts (first_name, last_name, email, phone, job_title, organization_id, status)
     VALUES (@first_name, @last_name, @email, @phone, @job_title, @organization_id, @status)`
  );
  const dealInsert = db.prepare(
    `INSERT INTO deals (name, organization_id, contact_id, stage, value, probability, close_date)
     VALUES (@name, @organization_id, @contact_id, @stage, @value, @probability, @close_date)`
  );
  const activityInsert = db.prepare(
    `INSERT INTO activities (type, contact_id, deal_id, description, happened_at, due_date, done)
     VALUES (@type, @contact_id, @deal_id, @description, @happened_at, @due_date, @done)`
  );

  const org = (name: string, website: string | null, industry: string, notes: string): number => {
    const info = orgInsert.run({ name, website, industry, notes });
    return Number(info.lastInsertRowid);
  };
  const contact = (
    first_name: string,
    last_name: string,
    email: string,
    phone: string,
    job_title: string,
    organization_id: number | null,
    status: ContactStatus
  ): number => {
    const info = contactInsert.run({
      first_name,
      last_name,
      email,
      phone,
      job_title,
      organization_id,
      status,
    });
    return Number(info.lastInsertRowid);
  };
  const deal = (
    name: string,
    organization_id: number | null,
    contact_id: number | null,
    stage: DealStage,
    value: number,
    probability: number,
    close_date: string
  ): number => {
    const info = dealInsert.run({
      name,
      organization_id,
      contact_id,
      stage,
      value,
      probability,
      close_date,
    });
    return Number(info.lastInsertRowid);
  };
  const activity = (
    type: ActivityType,
    contact_id: number | null,
    deal_id: number | null,
    description: string,
    happened_at: string,
    due_date: string | null,
    done: number
  ): void => {
    activityInsert.run({ type, contact_id, deal_id, description, happened_at, due_date, done });
  };

  const now = Date.now();
  const daysAgo = (d: number): string => new Date(now - d * 86400000).toISOString().replace("T", " ").replace("Z", "");
  const daysAhead = (d: number): string => new Date(now + d * 86400000).toISOString().slice(0, 10);
  const daysPast = (d: number): string => new Date(now - d * 86400000).toISOString().slice(0, 10);

  // Organizations
  const northwind = org(
    "Northwind Traders",
    "https://northwind.example.com",
    "Wholesale Food & Beverage",
    "Long-standing wholesale distributor. Prefers quarterly account reviews and a single point of contact."
  );
  const acme = org(
    "Acme Corporation",
    "https://acme.example.com",
    "Manufacturing",
    "Large industrial manufacturer. Buys in volume; decision cycle is 2-3 months."
  );
  const globex = org(
    "Globex Industries",
    "https://globex.example.com",
    "Logistics",
    "Growing logistics provider. Very responsive, strong potential for expansion."
  );
  const initech = org(
    "Initech",
    "https://initech.example.com",
    "Software",
    "Mid-size software firm. Interested in our enterprise tier."
  );
  const umbra = org(
    "Umbra Group",
    "https://umbra.example.com",
    "Retail",
    "Boutique retail chain opening new locations. Newer relationship."
  );
  const stark = org(
    "Stark Systems",
    "https://stark.example.com",
    "Technology",
    "Innovative hardware startup. Budget constrained but enthusiastic."
  );
  const wayne = org(
    "Wayne Enterprises",
    "https://wayne.example.com",
    "Conglomerate",
    "Well-funded, slow-moving procurement. Long-term value if we land it."
  );
  const hooli = org(
    "Hooli",
    "https://hooli.example.com",
    "Technology",
    "Fast-growing tech giant with aggressive timelines."
  );

  // Contacts
  const anna = contact("Anna", "Kowalski", "anna.kowalski@northwind.example.com", "+1 555-0101", "VP of Procurement", northwind, "customer");
  const marcus = contact("Marcus", "Chen", "marcus.chen@northwind.example.com", "+1 555-0102", "Head of Operations", northwind, "customer");
  const sofia = contact("Sofia", "Ramirez", "sofia.ramirez@acme.example.com", "+1 555-0111", "Director of Purchasing", acme, "qualified");
  const david = contact("David", "Okafor", "david.okafor@globex.example.com", "+1 555-0121", "VP Supply Chain", globex, "qualified");
  const emily = contact("Emily", "Zhang", "emily.zhang@initech.example.com", "+1 555-0131", "CTO", initech, "qualified");
  const liam = contact("Liam", "Nguyen", "liam.nguyen@umbra.example.com", "+1 555-0141", "Procurement Manager", umbra, "lead");
  const priya = contact("Priya", "Patel", "priya.patel@stark.example.com", "+1 555-0151", "CEO", stark, "lead");
  const ben = contact("Ben", "Carter", "ben.carter@wayne.example.com", "+1 555-0161", "SVP Strategic Accounts", wayne, "qualified");
  const olivia = contact("Olivia", "Brooks", "olivia.brooks@hooli.example.com", "+1 555-0171", "Head of Vendor Relations", hooli, "lead");

  // Deals
  const d1 = deal("Northwind annual supply contract", northwind, anna, "won", 125000, 100, daysPast(210));
  const d2 = deal("Northwind expansion — new regions", northwind, marcus, "negotiation", 75000, 75, daysAhead(30));
  const d3 = deal("Acme production line software", acme, sofia, "proposal", 98000, 60, daysAhead(45));
  const d4 = deal("Globex fleet tracking suite", globex, david, "negotiation", 150000, 80, daysAhead(20));
  const d5 = deal("Initech enterprise license", initech, emily, "qualified", 55000, 40, daysAhead(60));
  const d6 = deal("Umbra pilot rollout", umbra, liam, "new", 22000, 20, daysAhead(75));
  const d7 = deal("Stark starter package", stark, priya, "new", 15000, 15, daysAhead(90));
  const d8 = deal("Wayne long-term framework", wayne, ben, "qualified", 300000, 35, daysAhead(120));
  const d9 = deal("Hooli onboarding engagement", hooli, olivia, "lost", 40000, 0, daysPast(15));
  const d10 = deal("Acme renewal add-on", acme, sofia, "won", 42000, 100, daysPast(120));
  const d11 = deal("Globex Q3 expansion", globex, david, "proposal", 88000, 55, daysAhead(50));

  // Activities
  activity("email", anna, d1, "Sent final contract and signed agreement for the annual supply contract.", daysAgo(210), null, 0);
  activity("call", anna, d2, "Discussed regional expansion scope; Anna to share volume forecasts.", daysAgo(5), daysAhead(2), 0);
  activity("email", sofia, d3, "Sent updated proposal with revised pricing and implementation timeline.", daysAgo(8), daysAhead(7), 0);
  activity("call", david, d4, "Walked through fleet tracking demo. Budget approval expected next week.", daysAgo(3), daysAhead(4), 0);
  activity("note", emily, d5, "Emily wants a security review before moving forward.", daysAgo(12), null, 0);
  activity("call", liam, d6, "Intro call with procurement; sending starter deck today.", daysAgo(2), daysAhead(6), 0);
  activity("note", priya, d7, "Startup — needs budget-friendly option. Follow up after funding round.", daysAgo(9), daysAhead(14), 0);
  activity("email", ben, d8, "Sent framework proposal; Ben reviewing with his team.", daysAgo(15), daysAhead(10), 0);
  activity("call", olivia, d9, "Hooli went with an incumbent vendor this quarter. Keep in touch for next cycle.", daysAgo(15), daysPast(1), 1);
  activity("email", anna, null, "Thank-you note after signing the annual contract.", daysAgo(209), null, 0);
  activity("note", marcus, null, "Marcus mentioned a new regional office opening next year.", daysAgo(20), null, 0);
  activity("email", null, d4, "Shared integration docs with Globex engineering.", daysAgo(1), null, 0);
  activity("call", sofia, d10, "Confirming add-on scope ahead of renewal.", daysAgo(140), null, 0);
  activity("note", david, d11, "Q3 expansion draft scoped; waiting on volume estimates.", daysAgo(4), daysAhead(9), 0);
}

// --- Query helpers -----------------------------------------------------------

export const ORGANIZATION_COLUMNS = `
  o.id, o.name, o.website, o.industry, o.notes, o.created_at,
  (SELECT COUNT(*) FROM contacts c WHERE c.organization_id = o.id) AS contact_count,
  (SELECT COUNT(*) FROM deals d WHERE d.organization_id = o.id) AS deal_count,
  COALESCE((SELECT SUM(d.value) FROM deals d
    WHERE d.organization_id = o.id AND d.stage NOT IN ('won','lost')), 0) AS open_deal_value
`;

export function listOrganizations(db: Db): OrganizationWithDetails[] {
  return db
    .prepare(
      `SELECT ${ORGANIZATION_COLUMNS} FROM organizations o
       ORDER BY o.name COLLATE NOCASE ASC`
    )
    .all() as OrganizationWithDetails[];
}

export function getOrganization(db: Db, id: number): OrganizationWithDetails | undefined {
  return db
    .prepare(`SELECT ${ORGANIZATION_COLUMNS} FROM organizations o WHERE o.id = ?`)
    .get(id) as OrganizationWithDetails | undefined;
}

export function listContacts(db: Db): Contact[] {
  return db
    .prepare(
      `SELECT c.*, o.name AS organization_name
       FROM contacts c
       LEFT JOIN organizations o ON o.id = c.organization_id
       ORDER BY c.last_name COLLATE NOCASE ASC, c.first_name COLLATE NOCASE ASC`
    )
    .all() as Contact[];
}

export function getContact(db: Db, id: number): Contact | undefined {
  return db
    .prepare(
      `SELECT c.*, o.name AS organization_name
       FROM contacts c
       LEFT JOIN organizations o ON o.id = c.organization_id
       WHERE c.id = ?`
    )
    .get(id) as Contact | undefined;
}

export function listDeals(db: Db): Deal[] {
  return db
    .prepare(
      `SELECT d.*, o.name AS organization_name,
              (c.first_name || ' ' || c.last_name) AS contact_name
       FROM deals d
       LEFT JOIN organizations o ON o.id = d.organization_id
       LEFT JOIN contacts c ON c.id = d.contact_id
       ORDER BY d.created_at DESC`
    )
    .all() as Deal[];
}

export function getDeal(db: Db, id: number): Deal | undefined {
  return db
    .prepare(
      `SELECT d.*, o.name AS organization_name,
              (c.first_name || ' ' || c.last_name) AS contact_name
       FROM deals d
       LEFT JOIN organizations o ON o.id = d.organization_id
       LEFT JOIN contacts c ON c.id = d.contact_id
       WHERE d.id = ?`
    )
    .get(id) as Deal | undefined;
}

export function listActivities(db: Db): Activity[] {
  return db
    .prepare(
      `SELECT a.*, (c.first_name || ' ' || c.last_name) AS contact_name, d.name AS deal_name
       FROM activities a
       LEFT JOIN contacts c ON c.id = a.contact_id
       LEFT JOIN deals d ON d.id = a.deal_id
       ORDER BY a.happened_at DESC`
    )
    .all() as Activity[];
}

export function getActivity(db: Db, id: number): Activity | undefined {
  return db
    .prepare(
      `SELECT a.*, (c.first_name || ' ' || c.last_name) AS contact_name, d.name AS deal_name
       FROM activities a
       LEFT JOIN contacts c ON c.id = a.contact_id
       LEFT JOIN deals d ON d.id = a.deal_id
       WHERE a.id = ?`
    )
    .get(id) as Activity | undefined;
}
