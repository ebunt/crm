import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, Target } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Activity } from "../types";
import { formatCurrency, formatDate, stageTone, STAGE_LABELS } from "../utils";
import { Badge, ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { DealForm } from "../components/DealForm";
import { ActivityForm } from "../components/ActivityForm";
import { ActivityTimeline, toggleActivityDone } from "../components/ActivityTimeline";

export function DealDetailPage() {
  const { id } = useParams();
  const dealId = Number(id);
  const navigate = useNavigate();

  const dealState = useAsync(() => api.getDeal(dealId), [dealId]);
  const activitiesState = useAsync(() => api.listActivities(), [dealId]);
  const orgsState = useAsync(() => api.listOrganizations(), [dealId]);
  const contactsState = useAsync(() => api.listContacts(), [dealId]);

  const deal = dealState.data;
  const activities: Activity[] = (activitiesState.data ?? []).filter(
    (a) => a.deal_id === dealId
  );

  const [editing, setEditing] = useState(false);
  const [addingActivity, setAddingActivity] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  if (dealState.error) {
    return <div className="error-state">{dealState.error}</div>;
  }
  if (dealState.loading || !deal) {
    return <div className="loading">Loading deal…</div>;
  }

  const expectedRevenue = Math.round((deal.value * deal.probability) / 100);

  async function handleDelete() {
    if (!deal) return;
    setBusy(true);
    try {
      await api.deleteDeal(deal.id);
      navigate("/deals");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleDone(activity: Activity) {
    await toggleActivityDone(activity);
    activitiesState.reload();
  }

  async function handleDeleteActivity(activityId: number) {
    await api.deleteActivity(activityId);
    activitiesState.reload();
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to="/deals" className="muted" style={{ fontSize: 12.5 }}>
            <ArrowLeft size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
            Back to deals
          </Link>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            {deal.name}
          </h1>
          <div className="page-subtitle">
            {deal.organization_name ?? "No organization"}
            {deal.contact_name ? ` · ${deal.contact_name}` : ""}
          </div>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={() => setEditing(true)}>
            <Pencil /> Edit
          </button>
          <button className="btn btn-primary" onClick={() => setAddingActivity(true)}>
            <Plus /> Log activity
          </button>
          <button className="btn btn-danger" onClick={() => setDeleting(true)}>
            Delete
          </button>
        </div>
      </div>

      <div className="detail-layout">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Details</h2>
          </div>
          <div className="card-body">
            <div className="info-list">
              <div className="info-row">
                <span className="info-label">Stage</span>
                <span className="info-value">
                  <Badge tone={stageTone(deal.stage)}>{STAGE_LABELS[deal.stage]}</Badge>
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Value</span>
                <span className="info-value money">{formatCurrency(deal.value)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Probability</span>
                <span className="info-value">{deal.probability}%</span>
              </div>
              <div className="info-row">
                <span className="info-label">Expected revenue</span>
                <span className="info-value money">{formatCurrency(expectedRevenue)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Close date</span>
                <span className="info-value">{formatDate(deal.close_date)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Organization</span>
                <span className="info-value">
                  {deal.organization_id ? (
                    <Link to={`/organizations/${deal.organization_id}`}>
                      {deal.organization_name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Primary contact</span>
                <span className="info-value">
                  {deal.contact_id ? (
                    <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Activity timeline</h2>
            <button className="btn btn-sm btn-primary" onClick={() => setAddingActivity(true)}>
              <Plus /> Log activity
            </button>
          </div>
          <div className="card-body" style={{ padding: "10px 16px" }}>
            <ActivityTimeline
              activities={activities}
              onToggleDone={handleToggleDone}
              onDeleted={handleDeleteActivity}
            />
            {activities.length === 0 && (
              <EmptyState
                icon={<Target />}
                title="No activity yet"
                subtitle="Log a note, call or email to start this deal's timeline."
              />
            )}
          </div>
        </div>
      </div>

      {editing && (
        <Modal title="Edit deal" onClose={() => setEditing(false)}>
          <DealForm
            initial={deal}
            organizations={orgsState.data ?? []}
            contacts={contactsState.data ?? []}
            onSaved={() => {
              setEditing(false);
              dealState.reload();
            }}
            onCancel={() => setEditing(false)}
          />
        </Modal>
      )}

      {addingActivity && (
        <Modal title="Log activity" onClose={() => setAddingActivity(false)}>
          <ActivityForm
            dealId={deal.id}
            onSaved={() => {
              setAddingActivity(false);
              activitiesState.reload();
            }}
            onCancel={() => setAddingActivity(false)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete deal"
          message={
            <>
              Delete <strong>{deal.name}</strong>? This cannot be undone.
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
