import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarCheck, CheckCircle2, Mail, Phone, StickyNote } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Activity } from "../types";
import { DEAL_STAGES } from "../types";
import { formatCurrency, formatDate, relativeTime, stageColor, STAGE_LABELS, todayISO } from "../utils";
import { EmptyState } from "../components/ui";

const monthNames: Record<string, string> = {
  "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun",
  "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec",
};

function monthLabel(month: string): string {
  const [, mm] = month.split("-");
  return `${monthNames[mm] ?? mm} ${month.slice(0, 4)}`;
}

function chartData(rows: { month: string; value?: number; count?: number }[]) {
  return rows.map((r) => ({
    ...r,
    month: monthLabel(r.month),
  }));
}

const ACTIVITY_ICONS: Record<Activity["type"], typeof Mail> = {
  note: StickyNote,
  call: Phone,
  email: Mail,
};

export function DashboardPage() {
  const { data, loading, error, reload } = useAsync(() => api.getDashboard(), []);

  if (error) return <div className="error-state">{error}</div>;
  if (loading || !data) return <div className="loading">Loading dashboard…</div>;

  const today = todayISO();
  const overdue = data.tasks.filter((t) => t.overdue);
  const upcoming = data.tasks.filter((t) => !t.done && !t.overdue);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <div className="page-subtitle">How your sales are going, at a glance</div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card kpi">
          <div className="kpi-label">Open deal value</div>
          <div className="kpi-value money" style={{ color: "var(--blue)" }}>
            {formatCurrency(data.totalOpenValue)}
          </div>
          <div className="kpi-sub">
            {data.pipeline.filter((p) => p.count > 0 && p.stage !== "won" && p.stage !== "lost").reduce((s, p) => s + p.count, 0)} open deals
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Expected revenue</div>
          <div className="kpi-value money" style={{ color: "var(--amber)" }}>
            {formatCurrency(data.totalExpectedValue)}
          </div>
          <div className="kpi-sub">Value weighted by probability of close</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Revenue won</div>
          <div className="kpi-value money" style={{ color: "var(--green)" }}>
            {formatCurrency(data.totalWonValue)}
          </div>
          <div className="kpi-sub">
            {data.pipeline.find((p) => p.stage === "won")?.count ?? 0} won deals
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Follow-ups due</div>
          <div className="kpi-value" style={{ color: overdue.length > 0 ? "var(--red)" : "var(--text)" }}>
            {data.tasks.length}
          </div>
          <div className="kpi-sub">
            {overdue.length > 0 ? `${overdue.length} overdue · ` : ""}
            {upcoming.length} upcoming
          </div>
        </div>
      </div>

      <div className="dash-grid wide-right">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Deals won per month</h2>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData(data.dealsWonPerMonth)} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(32,157,215,0.08)" }}
                  contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
                />
                <Bar dataKey="count" name="Deals won" fill="var(--blue)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
            {data.dealsWonPerMonth.length === 0 && (
              <div className="chart-note">No won deals yet — mark a deal as Won to see it here.</div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Revenue won per month</h2>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData(data.revenuePerMonth)} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
                <YAxis tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(236,173,10,0.08)" }}
                  formatter={(v: number) => formatCurrency(v)}
                  contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
                />
                <Bar dataKey="value" name="Revenue" fill="var(--amber)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
            {data.revenuePerMonth.length === 0 && (
              <div className="chart-note">No revenue yet this period.</div>
            )}
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pipeline</h2>
          </div>
          <div className="card-body">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {DEAL_STAGES.map((stage) => {
                const row = data.pipeline.find((p) => p.stage === stage);
                if (!row) return null;
                const maxValue = Math.max(
                  ...data.pipeline.filter((p) => p.stage !== "won" && p.stage !== "lost").map((p) => p.value),
                  1
                );
                const pct = Math.round((row.value / maxValue) * 100);
                return (
                  <div key={stage}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <span className="dot" style={{ width: 9, height: 9, borderRadius: "50%", background: stageColor(stage), display: "inline-block" }} />
                        {STAGE_LABELS[stage]}
                      </span>
                      <span className="muted">
                        {row.count} · {formatCurrency(row.value)}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 4,
                        background: "var(--gray-soft)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(pct, stage === "won" || stage === "lost" || row.value === 0 ? 0 : 3)}%`,
                          height: "100%",
                          borderRadius: 4,
                          background: stageColor(stage),
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>
                    <div className="chart-note" style={{ marginTop: 3 }}>
                      Expected: <strong>{formatCurrency(row.expectedRevenue)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent activity</h2>
          </div>
          <div className="feed">
            {data.recentActivity.length === 0 && (
              <div className="muted" style={{ padding: 18, fontSize: 13 }}>
                No activity yet.
              </div>
            )}
            {data.recentActivity.map((a) => {
              const Icon = ACTIVITY_ICONS[a.type];
              return (
                <div className="feed-item" key={a.id}>
                  <div className={`timeline-icon ${a.type === "call" ? "call" : a.type === "email" ? "email" : "note"}`}>
                    <Icon />
                  </div>
                  <div className="feed-body">
                    <div className="feed-desc">{a.description}</div>
                    <div className="feed-meta">
                      {a.contact_name && (
                        <Link to={`/contacts/${a.contact_id}`}>{a.contact_name}</Link>
                      )}
                      {a.contact_name && a.deal_name && " · "}
                      {a.deal_name && <Link to={`/deals/${a.deal_id}`}>{a.deal_name}</Link>}
                      {a.contact_name || a.deal_name ? " · " : ""}
                      {relativeTime(a.happened_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upcoming & overdue follow-ups</h2>
          <span className="muted" style={{ fontSize: 12.5 }}>
            <CalendarCheck size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
            {today}
          </span>
        </div>
        {data.tasks.length === 0 && (
          <div style={{ padding: 18 }}>
            <EmptyState
              icon={<CheckCircle2 />}
              title="All caught up"
              subtitle="No pending follow-up tasks."
            />
          </div>
        )}
        <div className="task-list">
          {data.tasks.map((t) => (
            <label className={`task-item${t.done ? " done" : ""}`} key={t.id}>
              <input
                type="checkbox"
                className="task-check"
                checked={t.done === 1}
                onChange={() => reload()}
              />
              <span className="task-info">
                <span className="task-desc">{t.description}</span>
                <span className="task-meta">
                  {t.contact_name && <Link to={`/contacts/${t.contact_id}`}>{t.contact_name}</Link>}
                  {t.contact_name && (t.deal_name || t.due_date) ? " · " : ""}
                  {t.deal_name && <Link to={`/deals/${t.deal_id}`}>{t.deal_name}</Link>}
                  {t.deal_name && t.due_date ? " · " : ""}
                  {t.due_date ? `Due ${formatDate(t.due_date)}` : ""}
                  {t.due_date && t.overdue && " (overdue)"}
                </span>
              </span>
              <span className={`task-due${t.overdue ? " overdue" : ""}`}>
                {t.overdue ? "Overdue" : "Upcoming"}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
