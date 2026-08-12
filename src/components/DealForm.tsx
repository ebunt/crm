import { useMemo, useState, type FormEvent } from "react";
import type { Contact, Deal, Organization } from "../types";
import { DEAL_STAGES } from "../types";
import { STAGE_LABELS } from "../utils";
import { api } from "../api";

export function DealForm({
  initial,
  organizations,
  contacts,
  onSaved,
  onCancel,
  defaultOrganizationId,
  defaultContactId,
}: {
  initial?: Deal | null;
  organizations: Organization[];
  contacts: Contact[];
  onSaved: (deal: Deal) => void;
  onCancel: () => void;
  defaultOrganizationId?: number | null;
  defaultContactId?: number | null;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [organization_id, setOrgId] = useState(
    String(initial?.organization_id ?? defaultOrganizationId ?? "")
  );
  const [contact_id, setContactId] = useState(
    String(initial?.contact_id ?? defaultContactId ?? "")
  );
  const [stage, setStage] = useState(initial?.stage ?? "new");
  const [value, setValue] = useState(String(initial?.value ?? ""));
  const [probability, setProbability] = useState(String(initial?.probability ?? ""));
  const [close_date, setCloseDate] = useState(initial?.close_date ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const orgContacts = useMemo(() => {
    const orgId = organization_id ? Number(organization_id) : null;
    if (!orgId) return contacts;
    return contacts.filter((c) => c.organization_id === orgId);
  }, [organization_id, contacts]);

  function handleOrgChange(value: string) {
    setOrgId(value);
    const orgId = value ? Number(value) : null;
    if (orgId) {
      const matching = contacts.find((c) => c.organization_id === orgId);
      if (matching) setContactId(String(matching.id));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const numValue = Number(value || 0);
    const numProb = Number(probability || 0);
    if (!Number.isFinite(numValue) || numValue < 0) {
      setError("Value must be a positive number");
      return;
    }
    if (!Number.isFinite(numProb) || numProb < 0 || numProb > 100) {
      setError("Probability must be between 0 and 100");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name,
        organization_id: organization_id ? Number(organization_id) : null,
        contact_id: contact_id ? Number(contact_id) : null,
        stage,
        value: Math.round(numValue),
        probability: Math.round(numProb),
        close_date,
      };
      if (initial) {
        const updated = await api.updateDeal(initial.id, payload);
        onSaved(updated);
      } else {
        const created = await api.createDeal(payload);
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
          <label htmlFor="deal-name">Deal name *</label>
          <input
            id="deal-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Annual supply contract"
          />
        </div>
        <div className="field">
          <label htmlFor="deal-stage">Stage</label>
          <select id="deal-stage" value={stage} onChange={(e) => setStage(e.target.value as Deal["stage"])}>
            {DEAL_STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="deal-value">Value (USD)</label>
          <input
            id="deal-value"
            type="number"
            min={0}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="50000"
          />
        </div>
        <div className="field">
          <label htmlFor="deal-prob">Probability of close (%)</label>
          <input
            id="deal-prob"
            type="number"
            min={0}
            max={100}
            value={probability}
            onChange={(e) => setProbability(e.target.value)}
            placeholder="50"
          />
        </div>
        <div className="field">
          <label htmlFor="deal-close">Close date</label>
          <input
            id="deal-close"
            type="date"
            value={close_date}
            onChange={(e) => setCloseDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="deal-org">Organization</label>
          <select id="deal-org" value={organization_id} onChange={(e) => handleOrgChange(e.target.value)}>
            <option value="">— None —</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="deal-contact">Primary contact</label>
          <select id="deal-contact" value={contact_id} onChange={(e) => setContactId(e.target.value)}>
            <option value="">— None —</option>
            {orgContacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.first_name} {c.last_name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="modal-footer" style={{ padding: "18px 0 0", borderTop: "none" }}>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {initial ? "Save changes" : "Add deal"}
        </button>
      </div>
    </form>
  );
}
