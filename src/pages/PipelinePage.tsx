import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { api } from "../api";
import { useAsync } from "../hooks";
import type { Deal, DealStage } from "../types";
import { DEAL_STAGES } from "../types";
import { formatCurrency, stageColor, STAGE_LABELS } from "../utils";

export function PipelinePage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.listDeals(), []);
  const [optimistic, setOptimistic] = useState<Record<number, DealStage> | null>(null);
  const [saving, setSaving] = useState(false);

  const deals = useMemo(() => {
    if (!data) return [];
    return data.map((d) =>
      optimistic && optimistic[d.id] ? { ...d, stage: optimistic[d.id] } : d
    );
  }, [data, optimistic]);

  const byStage = useMemo(() => {
    const map = new Map<DealStage, Deal[]>();
    for (const stage of DEAL_STAGES) map.set(stage, []);
    for (const d of deals) {
      map.get(d.stage)?.push(d);
    }
    return map;
  }, [deals]);

  function columnStats(deals: Deal[]) {
    const value = deals.reduce((s, d) => s + d.value, 0);
    const expected = deals.reduce(
      (s, d) => s + Math.round((d.value * d.probability) / 100),
      0
    );
    return { value, expected };
  }

  async function handleDragEnd(result: DropResult) {
    const { destination, draggableId, source } = result;
    if (!destination || destination.droppableId === source.droppableId) return;

    const dealId = Number(draggableId);
    const newStage = destination.droppableId as DealStage;
    if (!DEAL_STAGES.includes(newStage)) return;

    setSaving(true);
    setOptimistic((prev) => ({ ...(prev ?? {}), [dealId]: newStage }));
    try {
      await api.setDealStage(dealId, newStage);
      setOptimistic(null);
      reload();
    } catch {
      setOptimistic(null);
    } finally {
      setSaving(false);
    }
  }

  if (error) return <div className="error-state">{error}</div>;
  if (loading) return <div className="loading">Loading pipeline…</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pipeline</h1>
          <div className="page-subtitle">
            Drag a deal between columns to update its stage
            {saving && " · Saving…"}
          </div>
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="pipeline subtle-scroll">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = byStage.get(stage) ?? [];
            const stats = columnStats(stageDeals);
            return (
              <Droppable droppableId={stage} key={stage}>
                {(provided, snapshot) => (
                  <div
                    className="pipeline-col"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={
                      snapshot.isDraggingOver
                        ? { outline: "2px solid var(--blue)", outlineOffset: -1 }
                        : undefined
                    }
                  >
                    <div className="pipeline-col-header">
                      <div className="pipeline-col-name">
                        <span
                          className="dot"
                          style={{ background: stageColor(stage) }}
                          aria-hidden
                        />
                        {STAGE_LABELS[stage]}
                      </div>
                      <div className="pipeline-col-stats">
                        <span className="val">{stageDeals.length}</span>
                        <span>{formatCurrency(stats.value)}</span>
                        <span className="muted" title="Expected revenue">
                          {formatCurrency(stats.expected)}
                        </span>
                      </div>
                    </div>
                    <div className="pipeline-cards">
                      {stageDeals.map((deal, index) => (
                        <Draggable draggableId={String(deal.id)} index={index} key={deal.id}>
                          {(dragProvided, dragSnapshot) => (
                            <div
                              className={`deal-card${dragSnapshot.isDragging ? " dragging" : ""}`}
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              onClick={() => navigate(`/deals/${deal.id}`)}
                              title={deal.name}
                            >
                              <div className="deal-card-title">{deal.name}</div>
                              <div className="deal-card-org">
                                {deal.organization_name ?? "No organization"}
                              </div>
                              <div className="deal-card-footer">
                                <span className="deal-card-value money">
                                  {formatCurrency(deal.value)}
                                </span>
                                <span className="deal-card-prob">{deal.probability}%</span>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {stageDeals.length === 0 && (
                        <div className="pipeline-empty-card">No deals</div>
                      )}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}
