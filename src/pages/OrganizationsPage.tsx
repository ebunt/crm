import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Organization, OrganizationWithDetails } from "../types";
import { filterOrganizations } from "../search";
import { formatCurrency } from "../utils";
import { ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { OrganizationForm } from "../components/OrganizationForm";

export function OrganizationsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.listOrganizations(), []);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Organization | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => filterOrganizations(data ?? [], search) as OrganizationWithDetails[], [data, search]);

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteOrganization(deleting.id);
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
          <h1 className="page-title">Organizations</h1>
          <div className="page-subtitle">
            {data ? `${data.length} companies` : "Companies you do business with"}
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus /> Add organization
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search />
          <input
            placeholder="Search organizations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading && <div className="loading">Loading organizations…</div>}
      {error && <div className="error-state">{error}</div>}

      {data && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Industry</th>
                <th>Website</th>
                <th style={{ textAlign: "right" }}>Contacts</th>
                <th style={{ textAlign: "right" }}>Deals</th>
                <th style={{ textAlign: "right" }}>Open value</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} onClick={() => navigate(`/organizations/${o.id}`)}>
                  <td>
                    <div className="cell-main">{o.name}</div>
                  </td>
                  <td>{o.industry || <span className="muted">—</span>}</td>
                  <td>
                    {o.website ? (
                      <a
                        href={o.website}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {o.website.replace(/^https?:\/\//, "")}
                      </a>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>{o.contact_count}</td>
                  <td style={{ textAlign: "right" }}>{o.deal_count}</td>
                  <td style={{ textAlign: "right" }}>
                    <span className="money">{formatCurrency(o.open_deal_value)}</span>
                  </td>
                  <td>
                    <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="icon-btn"
                        aria-label="Edit organization"
                        title="Edit"
                        onClick={() => setEditing(o)}
                      >
                        <Pencil />
                      </button>
                      <button
                        className="icon-btn danger"
                        aria-label="Delete organization"
                        title="Delete"
                        onClick={() => setDeleting(o)}
                      >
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
              icon={<Building2 />}
              title={search ? "No matching organizations" : "No organizations yet"}
              subtitle={search ? "Try a different search." : "Add your first organization to get started."}
            />
          )}
        </div>
      )}

      {creating && (
        <Modal title="Add organization" onClose={() => setCreating(false)}>
          <OrganizationForm
            onSaved={(org) => {
              setCreating(false);
              navigate(`/organizations/${org.id}`);
            }}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Edit organization" onClose={() => setEditing(null)}>
          <OrganizationForm
            initial={editing}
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
          title="Delete organization"
          message={
            <>
              Delete <strong>{deleting.name}</strong>? Its contacts and deals will be kept but no
              longer linked to this organization.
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
