import { Mail, Phone, StickyNote } from "lucide-react";
import { Link } from "react-router-dom";
import type { Activity } from "../types";
import { api } from "../api";
import { formatDate, relativeTime } from "../utils";

const TYPE_META: Record<Activity["type"], { icon: typeof Mail; className: string }> = {
  note: { icon: StickyNote, className: "note" },
  call: { icon: Phone, className: "call" },
  email: { icon: Mail, className: "email" },
};

export function ActivityTimeline({
  activities,
  onToggleDone,
  onDeleted,
}: {
  activities: Activity[];
  onToggleDone?: (activity: Activity) => void;
  onDeleted?: (id: number) => void;
}) {
  if (activities.length === 0) {
    return <div className="muted" style={{ padding: 12, fontSize: 13 }}>No activity logged yet.</div>;
  }

  return (
    <div className="timeline">
      {activities.map((a) => {
        const meta = TYPE_META[a.type];
        const Icon = meta.icon;
        return (
          <div className="timeline-item" key={a.id}>
            <div className={`timeline-icon ${meta.className}`}>
              <Icon />
            </div>
            <div className="timeline-body">
              <div className="timeline-meta">
                <span className="timeline-type">{a.type[0].toUpperCase() + a.type.slice(1)}</span>
                {a.due_date && (
                  <span className="badge badge-amber" style={{ fontSize: 11 }}>
                    Due {formatDate(a.due_date)}
                  </span>
                )}
                <span className="timeline-time">{relativeTime(a.happened_at)}</span>
                {a.due_date && (
                  <label style={{ marginLeft: "auto", display: "inline-flex", gap: 6, alignItems: "center", fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={a.done === 1}
                      onChange={() => onToggleDone?.(a)}
                      style={{ accentColor: "var(--blue)" }}
                    />
                    Done
                  </label>
                )}
              </div>
              <div className="timeline-desc">{a.description}</div>
              {(a.contact_name || a.deal_name) && (
                <div className="timeline-links">
                  {a.contact_name && (
                    <span>
                      <Link to={`/contacts/${a.contact_id}`}>{a.contact_name}</Link>
                    </span>
                  )}
                  {a.contact_name && a.deal_name && " · "}
                  {a.deal_name && (
                    <span>
                      <Link to={`/deals/${a.deal_id}`}>{a.deal_name}</Link>
                    </span>
                  )}
                </div>
              )}
              {onDeleted && (
                <button
                  className="icon-btn danger"
                  style={{ marginTop: 6 }}
                  onClick={() => onDeleted(a.id)}
                  aria-label="Delete activity"
                  title="Delete activity"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export async function toggleActivityDone(activity: Activity): Promise<Activity> {
  return api.updateActivity(activity.id, { done: activity.done === 1 ? 0 : 1 });
}
