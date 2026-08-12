import { useState, type FormEvent } from "react";
import type { Activity } from "../types";
import { ACTIVITY_TYPES } from "../types";
import { api } from "../api";

export function ActivityForm({
  contactId,
  dealId,
  onSaved,
  onCancel,
}: {
  contactId?: number | null;
  dealId?: number | null;
  onSaved: (activity: Activity) => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<Activity["type"]>("note");
  const [description, setDescription] = useState("");
  const [due_date, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const created = await api.createActivity({
        type,
        contact_id: contactId ?? null,
        deal_id: dealId ?? null,
        description,
        due_date: due_date || null,
        done: 0,
      });
      onSaved(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="form-error">{error}</div>}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="activity-type">Type</label>
          <select id="activity-type" value={type} onChange={(e) => setType(e.target.value as Activity["type"])}>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="activity-due">Follow-up due date</label>
          <input
            id="activity-due"
            type="date"
            value={due_date}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <div className="field full">
          <label htmlFor="activity-desc">Description *</label>
          <textarea
            id="activity-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="What happened, or what needs to happen…"
          />
        </div>
      </div>
      <div className="modal-footer" style={{ padding: "18px 0 0", borderTop: "none" }}>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Log activity
        </button>
      </div>
    </form>
  );
}
