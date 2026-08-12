import { useState, type FormEvent } from "react";
import type { Contact, Organization } from "../types";
import { CONTACT_STATUSES } from "../types";
import { STATUS_LABELS } from "../utils";
import { api } from "../api";

export function ContactForm({
  initial,
  organizations,
  onSaved,
  onCancel,
  defaultOrganizationId,
}: {
  initial?: Contact | null;
  organizations: Organization[];
  onSaved: (contact: Contact) => void;
  onCancel: () => void;
  defaultOrganizationId?: number | null;
}) {
  const [first_name, setFirstName] = useState(initial?.first_name ?? "");
  const [last_name, setLastName] = useState(initial?.last_name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [job_title, setJobTitle] = useState(initial?.job_title ?? "");
  const [organization_id, setOrgId] = useState(
    String(initial?.organization_id ?? defaultOrganizationId ?? "")
  );
  const [status, setStatus] = useState(initial?.status ?? "lead");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload = {
        first_name,
        last_name,
        email,
        phone,
        job_title,
        organization_id: organization_id ? Number(organization_id) : null,
        status,
      };
      if (initial) {
        const updated = await api.updateContact(initial.id, payload);
        onSaved(updated);
      } else {
        const created = await api.createContact(payload);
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
        <div className="field">
          <label htmlFor="contact-first">First name *</label>
          <input
            id="contact-first"
            value={first_name}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="contact-last">Last name *</label>
          <input
            id="contact-last"
            value={last_name}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="contact-email">Email</label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
          />
        </div>
        <div className="field">
          <label htmlFor="contact-phone">Phone</label>
          <input
            id="contact-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555-0100"
          />
        </div>
        <div className="field">
          <label htmlFor="contact-title">Job title</label>
          <input
            id="contact-title"
            value={job_title}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. VP of Sales"
          />
        </div>
        <div className="field">
          <label htmlFor="contact-status">Status</label>
          <select
            id="contact-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as Contact["status"])}
          >
            {CONTACT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label htmlFor="contact-org">Organization</label>
          <select
            id="contact-org"
            value={organization_id}
            onChange={(e) => setOrgId(e.target.value)}
          >
            <option value="">— None —</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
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
          {initial ? "Save changes" : "Add contact"}
        </button>
      </div>
    </form>
  );
}
