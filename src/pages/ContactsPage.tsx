import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Contact } from "../types";
import { CONTACT_STATUSES } from "../types";
import { filterContacts } from "../search";
import { STATUS_LABELS, statusTone } from "../utils";
import { Avatar, Badge, ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { ContactForm } from "../components/ContactForm";

export function ContactsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.listContacts(), []);
  const orgsState = useAsync(() => api.listOrganizations(), []);
  const organizations = orgsState.data ?? [];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState<Contact | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(
    () => filterContacts(data ?? [], search, statusFilter),
    [data, search, statusFilter]
  );

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteContact(deleting.id);
      setDeleting(null);
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Contacts</h1>
          <div className="page-subtitle">
            {data ? `${data.length} people` : "People you deal with"}
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus /> Add contact
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search />
          <input
            placeholder="Search contacts by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {CONTACT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {loading && <div className="loading">Loading contacts…</div>}
      {error && <div className="error-state">{error}</div>}

      {data && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Job title</th>
                <th>Organization</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Avatar first={c.first_name} last={c.last_name} tone={c.status === "customer" ? "green" : c.status === "qualified" ? "purple" : "blue"} />
                      <div>
                        <div className="cell-main">
                          {c.first_name} {c.last_name}
                        </div>
                        <div className="cell-sub">{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{c.job_title || <span className="muted">—</span>}</td>
                  <td>
                    {c.organization_name ? (
                      <span className="cell-sub">{c.organization_name}</span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>{c.email || <span className="muted">—</span>}</td>
                  <td>{c.phone || <span className="muted">—</span>}</td>
                  <td>
                    <Badge tone={statusTone(c.status)}>{STATUS_LABELS[c.status]}</Badge>
                  </td>
                  <td>
                    <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="icon-btn" aria-label="Edit contact" title="Edit" onClick={() => setEditing(c)}>
                        <Pencil />
                      </button>
                      <button className="icon-btn danger" aria-label="Delete contact" title="Delete" onClick={() => setDeleting(c)}>
                        <Trash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <EmptyState
              icon={<Users />}
              title={search || statusFilter ? "No matching contacts" : "No contacts yet"}
              subtitle={search || statusFilter ? "Try adjusting your search or filter." : "Add your first contact to get started."}
            />
          )}
        </div>
      )}

      {creating && (
        <Modal title="Add contact" onClose={() => setCreating(false)}>
          <ContactForm
            organizations={organizations}
            onSaved={(c) => {
              setCreating(false);
              navigate(`/contacts/${c.id}`);
            }}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Edit contact" onClose={() => setEditing(null)}>
          <ContactForm
            initial={editing}
            organizations={organizations}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete contact"
          message={
            <>
              Delete <strong>{deleting.first_name} {deleting.last_name}</strong>? This cannot be undone.
            </>
          }
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
