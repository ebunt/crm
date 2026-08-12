import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Mail, Pencil, Phone, Plus } from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Activity } from "../types";
import { formatDate, statusTone, STATUS_LABELS } from "../utils";
import { Avatar, Badge, ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { ContactForm } from "../components/ContactForm";
import { ActivityForm } from "../components/ActivityForm";
import { ActivityTimeline, toggleActivityDone } from "../components/ActivityTimeline";

export function ContactDetailPage() {
  const { id } = useParams();
  const contactId = Number(id);
  const navigate = useNavigate();

  const contactState = useAsync(() => api.getContact(contactId), [contactId]);
  const activitiesState = useAsync(() => api.listActivities(), [contactId]);
  const orgsState = useAsync(() => api.listOrganizations(), [contactId]);

  const contact = contactState.data;
  const activities: Activity[] = (activitiesState.data ?? []).filter(
    (a) => a.contact_id === contactId
  );

  const [editing, setEditing] = useState(false);
  const [addingActivity, setAddingActivity] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  if (contactState.error) {
    return <div className="error-state">{contactState.error}</div>;
  }
  if (contactState.loading || !contact) {
    return <div className="loading">Loading contact…</div>;
  }

  async function handleDelete() {
    if (!contact) return;
    setBusy(true);
    try {
      await api.deleteContact(contact.id);
      navigate("/contacts");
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
          <Link to="/contacts" className="muted" style={{ fontSize: 12.5 }}>
            <ArrowLeft size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
            Back to contacts
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6 }}>
            <Avatar
              first={contact.first_name}
              last={contact.last_name}
              tone={contact.status === "customer" ? "green" : contact.status === "qualified" ? "purple" : "blue"}
            />
            <div>
              <h1 className="page-title">
                {contact.first_name} {contact.last_name}
              </h1>
              <div className="page-subtitle">{contact.job_title || "No job title"}</div>
            </div>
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
                <span className="info-label">
                  <Mail size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Email
                </span>
                <span className="info-value">
                  {contact.email ? (
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">
                  <Phone size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Phone
                </span>
                <span className="info-value">{contact.phone || "—"}</span>
              </div>
              <div className="info-row">
                <span className="info-label">
                  <Building2 size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                  Organization
                </span>
                <span className="info-value">
                  {contact.organization_id ? (
                    <Link to={`/organizations/${contact.organization_id}`}>
                      {contact.organization_name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Status</span>
                <span className="info-value">
                  <Badge tone={statusTone(contact.status)}>{STATUS_LABELS[contact.status]}</Badge>
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Added</span>
                <span className="info-value">{formatDate(contact.created_at)}</span>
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
                icon={<Mail />}
                title="No activity yet"
                subtitle="Log a note, call or email to start this contact's timeline."
              />
            )}
          </div>
        </div>
      </div>

      {editing && (
        <Modal title="Edit contact" onClose={() => setEditing(false)}>
          <ContactForm
            initial={contact}
            organizations={orgsState.data ?? []}
            onSaved={() => {
              setEditing(false);
              contactState.reload();
            }}
            onCancel={() => setEditing(false)}
          />
        </Modal>
      )}

      {addingActivity && (
        <Modal title="Log activity" onClose={() => setAddingActivity(false)}>
          <ActivityForm
            contactId={contact.id}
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
          title="Delete contact"
          message={
            <>
              Delete <strong>{contact.first_name} {contact.last_name}</strong>? This cannot be undone.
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
