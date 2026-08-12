import type { Contact, Deal, Organization } from "./types.js";

function matchesQuery(q: string, values: (string | null | undefined)[]): boolean {
  if (!q) return true;
  return values.some((v) => (v ?? "").toLowerCase().includes(q));
}

export function filterOrganizations(
  list: Organization[],
  query: string
): Organization[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((o) =>
    matchesQuery(q, [o.name, o.industry, o.website])
  );
}

export function filterContacts(
  list: Contact[],
  query: string,
  status: string
): Contact[] {
  const q = query.trim().toLowerCase();
  return list.filter((c) => {
    if (status && c.status !== status) return false;
    if (!q) return true;
    return matchesQuery(q, [
      c.first_name,
      c.last_name,
      `${c.first_name} ${c.last_name}`,
      c.email,
      c.job_title,
      c.organization_name,
    ]);
  });
}

export function filterDeals(list: Deal[], query: string, stage: string): Deal[] {
  const q = query.trim().toLowerCase();
  return list.filter((d) => {
    if (stage && d.stage !== stage) return false;
    if (!q) return true;
    return matchesQuery(q, [d.name, d.organization_name, d.contact_name]);
  });
}