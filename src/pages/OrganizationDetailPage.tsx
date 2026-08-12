import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Globe, Pencil, Plus, Target } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import { formatCurrency, stageColor } from "../utils";
import { ConfirmDialog, Modal } from "../components/ui";
import { OrganizationForm } from "../components/OrganizationForm";
import { DealForm } from "../components/DealForm";
import { ContactForm } from "../components/ContactForm";

export function OrganizationDetailPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const navigate = useNavigate();

  const orgState = useAsync(() => api.getOrganization(orgId), [orgId]);
  const contactsState = useAsync(() => api.listContacts(), [orgId]);
  const dealsState = useAsync(() => api.listDeals(), [orgId]);

  const org = orgState.data;
  const contacts = contactsState.data?.filter((c) => c.organization_id === orgId) ?? [];
  const deals = dealsState.data?.filter((d) => d.organization_id === orgId) ?? [];

  const [editing, setEditing] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  const openValue = deals
    .filter((d) => d.stage !== "won" && d.stage !== "lost")
    .reduce((s, d) => s + d.value, 0);
  const wonValue = deals
    .filter((d) => d.stage === "won")
    .reduce((s, d) => s + d.value, 0);

  if (orgState.error) {
    return <div className="error-state">{orgState.error}</div>;
  }

  if (orgState.loading || !org) {
    return <div className="loading">Loading organization…</div>;
  }

  async function handleDelete() {
    if (!org) return;
    setBusy(true);
    try {
      await api.deleteOrganization(org.id);
      navigate("/organizations");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to="/organizations" className="muted" style={{ fontSize: 12.5 }}>
            <ArrowLeft size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
            Back to organizations
          </Link>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            {org.name}
          </h1>
          <div className="page-subtitle">{org.industry || "No industry set"}</div>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={() => setEditing(true)}>
            <Pencil /> Edit
          </button>
          <button className="btn btn-primary" onClick={() => setAddingDeal(true)}>
            <Plus /> Add deal
          </button>
          <button className="btn btn-primary" onClick={() => setAddingContact(true)}>
            <Plus /> Add contact
          </button>
          <button className="btn btn-danger" onClick={() => setDeleting(true)}>
            Delete
          </button>
        </div>
      </div>

      <div className="detail-layout">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">About</h2>
          </div>
          <div className="card-body">
            <div className="info-list">
              <div className="info-row">
                <span className="info-label">
                  <Globe size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Website
                </span>
                <span className="info-value">
                  {org.website ? (
                    <a href={org.website} target="_blank" rel="noreferrer">
                      {org.website}
                    </a>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Industry</span>
                <span className="info-value">{org.industry || "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Contacts</span>
                <span className="info-value">{contacts.length}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Deals</span>
                <span className="info-value">{deals.length}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Open deal value</span>
                <span className="info-value money">{formatCurrency(openValue)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Won value</span>
                <span className="info-value money">{formatCurrency(wonValue)}</span>
              </div>
            </div>
            {org.notes && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)", whiteSpace: "pre-wrap", color: "var(--text-secondary)", fontSize: 13.5 }}>
                {org.notes}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Building2 size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
              Contacts
            </h2>
          </div>
          <div className="card-body" style={{ padding: 8 }}>
            {contacts.length === 0 && (
              <div className="muted" style={{ padding: 12, fontSize: 13 }}>
                No contacts yet.
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              {contacts.map((c) => (
                <Link
                  key={c.id}
                  to={`/contacts/${c.id}`}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 6, color: "var(--text)" }}
                  className="hover-row"
                >
                  <span style={{ fontWeight: 550 }}>
                    {c.first_name} {c.last_name}
                  </span>
                  <span className="muted" style={{ fontSize: 12.5 }}>
                    {c.job_title || c.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Target size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
            Deals
          </h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Stage</th>
                <th>Contact</th>
                <th style={{ textAlign: "right" }}>Value</th>
                <th style={{ textAlign: "right" }}>Prob.</th>
                <th>Close date</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((d) => (
                <tr key={d.id} onClick={() => navigate(`/deals/${d.id}`)}>
                  <td className="cell-main">{d.name}</td>
                  <td>
                    <span className="stage-dot" style={{ background: stageColor(d.stage), marginRight: 7 }} />
                    <span style={{ textTransform: "capitalize" }}>{d.stage}</span>
                  </td>
                  <td>{d.contact_name || <span className="muted">—</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    <span className="money">{formatCurrency(d.value)}</span>
                  </td>
                  <td style={{ textAlign: "right" }}>{d.probability}%</td>
                  <td>{d.close_date || <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {deals.length === 0 && (
            <div className="muted" style={{ padding: 18, fontSize: 13 }}>
              No deals yet.
            </div>
          )}
        </div>
      </div>

      {editing && (
        <Modal title="Edit organization" onClose={() => setEditing(false)}>
          <OrganizationForm
            initial={org}
            onSaved={() => {
              setEditing(false);
              orgState.reload();
            }}
            onCancel={() => setEditing(false)}
          />
        </Modal>
      )}

      {addingContact && (
        <Modal title="Add contact" onClose={() => setAddingContact(false)}>
          <ContactForm
            organizations={[org]}
            defaultOrganizationId={org.id}
            onSaved={(c) => {
              setAddingContact(false);
              contactsState.reload();
              navigate(`/contacts/${c.id}`);
            }}
            onCancel={() => setAddingContact(false)}
          />
        </Modal>
      )}

      {addingDeal && (
        <Modal title="Add deal" onClose={() => setAddingDeal(false)}>
          <DealForm
            organizations={[org]}
            contacts={contacts}
            defaultOrganizationId={org.id}
            onSaved={(d) => {
              setAddingDeal(false);
              dealsState.reload();
              navigate(`/deals/${d.id}`);
            }}
            onCancel={() => setAddingDeal(false)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete organization"
          message={
            <>
              Delete <strong>{org.name}</strong>? This cannot be undone.
            </>
          }
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
    </div>
  );
}
