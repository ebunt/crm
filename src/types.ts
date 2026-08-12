export type ContactStatus = "lead" | "qualified" | "customer";

export type DealStage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";

export type ActivityType = "note" | "call" | "email";

export const CONTACT_STATUSES: ContactStatus[] = ["lead", "qualified", "customer"];

export const DEAL_STAGES: DealStage[] = [
  "new",
  "qualified",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

export const ACTIVITY_TYPES: ActivityType[] = ["note", "call", "email"];

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
}

export interface Contact {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: ContactStatus;
  created_at: string;
  organization_name?: string | null;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  contact_id: number | null;
  stage: DealStage;
  value: number;
  probability: number;
  close_date: string | null;
  created_at: string;
  organization_name?: string | null;
  contact_name?: string | null;
}

export interface Activity {
  id: number;
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  description: string;
  happened_at: string;
  due_date: string | null;
  done: number;
  contact_name?: string | null;
  deal_name?: string | null;
}

export interface DealWithDetails extends Deal {
  organization_name: string | null;
  contact_name: string | null;
}

export interface OrganizationWithDetails extends Organization {
  contact_count: number;
  deal_count: number;
  open_deal_value: number;
}

export interface DashboardData {
  dealsWonPerMonth: { month: string; count: number }[];
  revenuePerMonth: { month: string; value: number }[];
  pipeline: { stage: DealStage; count: number; value: number; expectedRevenue: number }[];
  totalWonValue: number;
  totalOpenValue: number;
  totalExpectedValue: number;
  recentActivity: Activity[];
  tasks: (Activity & { overdue: boolean })[];
}
