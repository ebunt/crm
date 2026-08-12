import type {
  Activity,
  Contact,
  DashboardData,
  Deal,
  Organization,
  OrganizationWithDetails,
} from "./types";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listOrganizations: () => request<OrganizationWithDetails[]>("GET", "/organizations"),
  getOrganization: (id: number) => request<OrganizationWithDetails>("GET", `/organizations/${id}`),
  createOrganization: (data: Partial<Organization>) =>
    request<Organization>("POST", "/organizations", data),
  updateOrganization: (id: number, data: Partial<Organization>) =>
    request<Organization>("PUT", `/organizations/${id}`, data),
  deleteOrganization: (id: number) => request<{ ok: true }>("DELETE", `/organizations/${id}`),

  listContacts: () => request<Contact[]>("GET", "/contacts"),
  getContact: (id: number) => request<Contact>("GET", `/contacts/${id}`),
  createContact: (data: Partial<Contact>) => request<Contact>("POST", "/contacts", data),
  updateContact: (id: number, data: Partial<Contact>) =>
    request<Contact>("PUT", `/contacts/${id}`, data),
  deleteContact: (id: number) => request<{ ok: true }>("DELETE", `/contacts/${id}`),

  listDeals: () => request<Deal[]>("GET", "/deals"),
  getDeal: (id: number) => request<Deal>("GET", `/deals/${id}`),
  createDeal: (data: Partial<Deal>) => request<Deal>("POST", "/deals", data),
  updateDeal: (id: number, data: Partial<Deal>) => request<Deal>("PUT", `/deals/${id}`, data),
  deleteDeal: (id: number) => request<{ ok: true }>("DELETE", `/deals/${id}`),
  setDealStage: (id: number, stage: Deal["stage"]) =>
    request<Deal>("PATCH", `/deals/${id}/stage`, { stage }),

  listActivities: () => request<Activity[]>("GET", "/activities"),
  getActivity: (id: number) => request<Activity>("GET", `/activities/${id}`),
  createActivity: (data: Partial<Activity>) =>
    request<Activity>("POST", "/activities", data),
  updateActivity: (id: number, data: Partial<Activity>) =>
    request<Activity>("PATCH", `/activities/${id}`, data),
  deleteActivity: (id: number) => request<{ ok: true }>("DELETE", `/activities/${id}`),

  getDashboard: () => request<DashboardData>("GET", "/dashboard"),
};
