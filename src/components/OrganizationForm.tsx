import { useState, type FormEvent } from "react";
import type { Organization } from "../types";
import { api } from "../api";

export function OrganizationForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: Organization | null;
  onSaved: (org: Organization) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [website, setWebsite] = useState(initial?.website ?? "");
  const [industry, setIndustry] = useState(initial?.industry ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (initial) {
        const updated = await api.updateOrganization(initial.id, {
          name,
          website,
          industry,
          notes,
        });
        onSaved(updated);
      } else {
        const created = await api.createOrganization({ name, website, industry, notes });
        onSaved(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="form-error">{error}</div>}
      <div className="form-grid">
        <div className="field full">
          <label htmlFor="org-name">Name *</label>
          <input
            id="org-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Northwind Traders"
          />
        </div>
        <div className="field">
          <label htmlFor="org-website">Website</label>
          <input
            id="org-website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com"
          />
        </div>
        <div className="field">
          <label htmlFor="org-industry">Industry</label>
          <input
            id="org-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Manufacturing"
          />
        </div>
        <div className="field full">
          <label htmlFor="org-notes">Notes</label>
          <textarea
            id="org-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything worth remembering about this organization"
          />
        </div>
      </div>
      <div className="modal-footer" style={{ padding: "18px 0 0", borderTop: "none" }}>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {initial ? "Save changes" : "Add organization"}
        </button>
      </div>
    </form>
  );
}
