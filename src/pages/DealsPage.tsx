import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Search, Target, Trash2 } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Deal } from "../types";
import { filterDeals } from "../search";
import { formatCurrency, formatDate, STAGE_LABELS, stageTone } from "../utils";
import { Badge, ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { DealForm } from "../components/DealForm";

export function DealsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.listDeals(), []);
  const orgsState = useAsync(() => api.listOrganizations(), []);
  const contactsState = useAsync(() => api.listContacts(), []);
  const organizations = orgsState.data ?? [];
  const contacts = contactsState.data ?? [];

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [editing, setEditing] = useState<Deal | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(
    () => filterDeals(data ?? [], search, stageFilter),
    [data, search, stageFilter]
  );

  const totalValue = filtered.reduce((s, d) => s + d.value, 0);

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteDeal(deleting.id);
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
          <h1 className="page-title">Deals</h1>
          <div className="page-subtitle">
            {data ? `${data.length} deals · ${formatCurrency(totalValue)} total` : "Deals you're working on"}
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus /> Add deal
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search />
          <input
            placeholder="Search deals…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select-filter"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          aria-label="Filter by stage"
        >
          <option value="">All stages</option>
          {Object.entries(STAGE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading && <div className="loading">Loading deals…</div>}
      {error && <div className="error-state">{error}</div>}

      {data && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Stage</th>
                <th>Organization</th>
                <th>Contact</th>
                <th style={{ textAlign: "right" }}>Value</th>
                <th style={{ textAlign: "right" }}>Prob.</th>
                <th>Close date</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id} onClick={() => navigate(`/deals/${d.id}`)}>
                  <td>
                    <div className="cell-main">{d.name}</div>
                  </td>
                  <td>
                    <Badge tone={stageTone(d.stage)}>{STAGE_LABELS[d.stage]}</Badge>
                  </td>
                  <td>{d.organization_name || <span className="muted">—</span>}</td>
                  <td>{d.contact_name || <span className="muted">—</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    <span className="money">{formatCurrency(d.value)}</span>
                  </td>
                  <td style={{ textAlign: "right" }}>{d.probability}%</td>
                  <td>{formatDate(d.close_date)}</td>
                  <td>
                    <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="icon-btn" aria-label="Edit deal" title="Edit" onClick={() => setEditing(d)}>
                        <Pencil />
                      </button>
                      <button className="icon-btn danger" aria-label="Delete deal" title="Delete" onClick={() => setDeleting(d)}>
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
              icon={<Target />}
              title={search || stageFilter ? "No matching deals" : "No deals yet"}
              subtitle={search || stageFilter ? "Try adjusting your search or filter." : "Add your first deal to get started."}
            />
          )}
        </div>
      )}

      {creating && (
        <Modal title="Add deal" onClose={() => setCreating(false)}>
          <DealForm
            organizations={organizations}
            contacts={contacts}
            onSaved={(d) => {
              setCreating(false);
              navigate(`/deals/${d.id}`);
            }}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Edit deal" onClose={() => setEditing(null)}>
          <DealForm
            initial={editing}
            organizations={organizations}
            contacts={contacts}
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
          title="Delete deal"
          message={
            <>
              Delete <strong>{deleting.name}</strong>? This cannot be undone.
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
