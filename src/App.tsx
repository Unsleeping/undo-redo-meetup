import { useEffect, useMemo, useOptimistic, useState, useTransition, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useQuery } from '@tanstack/react-query';
import { fetchFoods, fetchPreferences, fetchUsers } from './api';
import { lanes, type DropTarget, type Food, type LaneId, type User } from './domain';
import { useHistory } from './history/useHistory';

function Spinner({ label }: { label: string }) {
  return (
    <span className="spinner-row" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </span>
  );
}

function Avatar({ user, compact = false }: { user: User; compact?: boolean }) {
  return (
    <span className={compact ? 'avatar avatar--compact' : 'avatar'} style={{ '--avatar': user.color } as React.CSSProperties}>
      {user.initials}
    </span>
  );
}

function DragHandle() {
  return <span className="drag-handle" aria-hidden="true">⠿</span>;
}

function SidebarPerson({ user }: { user: User }) {
  const draggable = useDraggable({ id: `drag:${user.id}`, data: { userId: user.id } });
  return (
    <button
      ref={draggable.setNodeRef}
      className="person-row"
      style={{ transform: draggable.transform ? `translate3d(${draggable.transform.x}px, ${draggable.transform.y}px, 0)` : undefined }}
      {...draggable.listeners}
      {...draggable.attributes}
    >
      <Avatar user={user} compact />
      <span>
        <strong>{user.name}</strong>
        <small>{user.role} · {user.handle}</small>
      </span>
      <DragHandle />
    </button>
  );
}

type UserCardProps = {
  user: User;
  foods: Food[];
  preferenceIds: string[];
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onHydrate: (userId: string, foodIds: string[]) => void;
  onAddFood: (userId: string, foodId: string) => Promise<void>;
  onRemoveFood: (userId: string, foodId: string) => void;
};

function UserCard({ user, foods, preferenceIds, expanded, onExpandedChange, onHydrate, onAddFood, onRemoveFood }: UserCardProps) {
  const [optimisticPreferenceIds, addOptimisticFoodId] = useOptimistic<string[], string>(
    preferenceIds,
    (current, foodId) => [...current, foodId],
  );
  const [isPending, startTransition] = useTransition();
  const draggable = useDraggable({ id: `drag:${user.id}`, data: { userId: user.id } });
  const droppable = useDroppable({ id: `user:${user.id}`, data: { userId: user.id } });
  const preferencesQuery = useQuery({
    queryKey: ['preferences', user.id],
    queryFn: () => fetchPreferences(user.id),
    enabled: expanded,
  });

  useEffect(() => {
    if (preferencesQuery.data) onHydrate(user.id, preferencesQuery.data);
  }, [onHydrate, preferencesQuery.data, user.id]);

  const visiblePreferenceIds = [...new Set(optimisticPreferenceIds)];
  const availableFoods = foods.filter((food) => !visiblePreferenceIds.includes(food.id));

  const applyFood = (foodId: string) => {
    startTransition(async () => {
      addOptimisticFoodId(foodId);
      await onAddFood(user.id, foodId);
    });
  };

  return (
    <article ref={(node) => { draggable.setNodeRef(node); droppable.setNodeRef(node); }} className={`user-card ${draggable.isDragging ? 'is-dragging' : ''} ${droppable.isOver ? 'is-over' : ''}`}>
      <header className="user-card__header">
        <button className="card-drag" {...draggable.listeners} {...draggable.attributes} aria-label={`Move ${user.name}`}>
          <DragHandle />
          <Avatar user={user} />
        </button>
        <span className="user-identity">
          <strong>{user.name}</strong>
          <small>{user.role}</small>
        </span>
        <button className="accordion-button" onClick={() => onExpandedChange(!expanded)} aria-expanded={expanded}>
          <span>{visiblePreferenceIds.length}</span>
          <svg className={expanded ? 'chevron chevron--open' : 'chevron'} viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 4.25 6 7.75l3.5-3.5" />
          </svg>
        </button>
      </header>

      {expanded && (
        <section className="preferences-panel">
          <div className="preferences-title">
            <span>Food preferences</span>
            {isPending && <span className="saving-pill">transition pending</span>}
          </div>
          {preferencesQuery.isLoading && <Spinner label="Loading their palate…" />}
          {preferencesQuery.isError && <p className="error-copy">Could not load preferences.</p>}
          {preferencesQuery.isSuccess && (
            <>
              <div className="selected-foods">
                {visiblePreferenceIds.length === 0 && <span className="empty-copy">No favorites yet</span>}
                {visiblePreferenceIds.map((foodId) => {
                  const food = foods.find((item) => item.id === foodId);
                  if (!food) return null;
                  const optimistic = !preferenceIds.includes(foodId);
                  return (
                    <button className={`food-chip food-chip--selected ${optimistic ? 'is-optimistic' : ''}`} key={food.id} onClick={() => onRemoveFood(user.id, food.id)}>
                      {food.emoji} {food.name} <span>×</span>
                    </button>
                  );
                })}
              </div>
              <div className="food-picker" aria-label="Add food preference">
                {availableFoods.map((food) => (
                  <button key={food.id} onClick={() => applyFood(food.id)} disabled={isPending} title={`Add ${food.name}`}>
                    <span>{food.emoji}</span>
                    <small>{food.name}</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </article>
  );
}

function DropZone({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id });
  return <div ref={setNodeRef} className={`${className} ${isOver ? 'is-over' : ''}`}>{children}</div>;
}

function formatBytes(bytes: number) {
  if (bytes < 1_024) return `${bytes} B`;
  return `${(bytes / 1_024).toFixed(1)} KB`;
}

export function App() {
  const controller = useHistory();
  const usersQuery = useQuery({ queryKey: ['users'], queryFn: fetchUsers });
  const foodsQuery = useQuery({ queryKey: ['foods'], queryFn: fetchFoods });
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [expandedUserIds, setExpandedUserIds] = useState<Set<string>>(() => new Set());
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const userById = useMemo(
    () => new Map((usersQuery.data ?? []).map((user) => [user.id, user])),
    [usersQuery.data],
  );
  const unassignedUsers = (usersQuery.data ?? []).filter((user) => !controller.state.laneByUser[user.id]);

  const setUserExpanded = (userId: string, expanded: boolean) => {
    setExpandedUserIds((current) => {
      const next = new Set(current);
      if (expanded) next.add(userId);
      else next.delete(userId);
      return next;
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveUserId(String(event.active.data.current?.userId ?? ''));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveUserId(null);
    if (!event.over) return;
    const userId = String(event.active.data.current?.userId ?? '');
    const overId = String(event.over.id);
    let target: DropTarget | undefined;
    let targetIndex: number | undefined;

    if (overId === 'sidebar') target = 'sidebar';
    if (overId.startsWith('lane:')) target = overId.replace('lane:', '') as LaneId;
    if (overId.startsWith('user:')) {
      const targetUserId = overId.replace('user:', '');
      target = controller.state.laneByUser[targetUserId];
      if (target) targetIndex = controller.state.orderByLane[target].indexOf(targetUserId);
    }

    if (target) controller.move(userId, target, targetIndex);
  };

  const activeUser = activeUserId ? userById.get(activeUserId) : undefined;
  const foods = foodsQuery.data ?? [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="stage-badge"><span />{controller.debug.strategy}</div>
        <div className="history-actions">
          <button onClick={controller.undo} disabled={!controller.canUndo} aria-label="Undo">↶ <span>Undo</span></button>
          <button onClick={controller.redo} disabled={!controller.canRedo} aria-label="Redo">↷ <span>Redo</span></button>
        </div>
      </header>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="workspace">
          <DropZone id="sidebar" className="sidebar">
            <div className="sidebar__heading">
              <div>
                <p className="eyebrow">Available people</p>
                <h2>Drop a foodie in</h2>
              </div>
              <span className="count-badge">{unassignedUsers.length}</span>
            </div>
            <p className="sidebar__copy">Drag someone onto the board. Return them here to unassign.</p>
            <div className="people-list">
              {usersQuery.isLoading && <Spinner label="Loading people…" />}
              {unassignedUsers.map((user) => <SidebarPerson key={user.id} user={user} />)}
              {usersQuery.isSuccess && unassignedUsers.length === 0 && <div className="sidebar-empty">Everyone is on the board.</div>}
            </div>
            <div className="latency-card">
              <span className="latency-card__icon">⌁</span>
              <div><strong>Network simulation</strong><small>420–2,300 ms · intentionally slow</small></div>
            </div>
          </DropZone>

          <section className="board-area">
            <div className="board-heading">
              <div>
                <p className="eyebrow">Friday tasting cohort</p>
                <h2>Move people through the journey</h2>
              </div>
              <p>{Object.keys(controller.state.laneByUser).length} of {usersQuery.data?.length ?? 0} assigned</p>
            </div>
            <div className="board-grid">
              {lanes.map((lane) => (
                <DropZone key={lane.id} id={`lane:${lane.id}`} className="lane">
                  <header className="lane__header" style={{ '--lane': lane.accent } as React.CSSProperties}>
                    <div><span className="lane-dot" /><strong>{lane.label}</strong></div>
                    <span>{controller.state.orderByLane[lane.id].length}</span>
                    <small>{lane.note}</small>
                  </header>
                  <div className="lane__cards">
                    {controller.state.orderByLane[lane.id].map((userId) => {
                      const user = userById.get(userId);
                      return user ? (
                        <UserCard
                          key={user.id}
                          user={user}
                          foods={foods}
                          preferenceIds={controller.state.preferencesByUser[user.id] ?? []}
                          expanded={expandedUserIds.has(user.id)}
                          onExpandedChange={(expanded) => setUserExpanded(user.id, expanded)}
                          onHydrate={controller.hydrate}
                          onAddFood={controller.addFood}
                          onRemoveFood={controller.removeFood}
                        />
                      ) : null;
                    })}
                    {controller.state.orderByLane[lane.id].length === 0 && <div className="lane-empty"><span>＋</span>Drop a person here</div>}
                  </div>
                </DropZone>
              ))}
            </div>
          </section>

          <aside className="debug-panel">
            <p className="eyebrow">History inspector</p>
            <h2>{controller.debug.headline}</h2>
            <div className="debug-metrics">
              <div><span>Undo</span><strong>{controller.debug.historyDepth}</strong></div>
              <div><span>Redo</span><strong>{controller.debug.redoDepth}</strong></div>
              <div><span>Stored</span><strong>{formatBytes(controller.debug.storedBytes)}</strong></div>
            </div>
            <div className="history-track"><span style={{ width: `${Math.min(100, controller.debug.historyDepth * 10)}%` }} /></div>
            <ul>{controller.debug.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
            <div className="question-card">
              <span>Meetup question</span>
              <strong>What should one click undo?</strong>
              <p>A state mutation, a network phase, or the user’s whole intent?</p>
            </div>
          </aside>
        </div>
        <DragOverlay>
          {activeUser && <div className="drag-overlay"><Avatar user={activeUser} compact /><strong>{activeUser.name}</strong></div>}
        </DragOverlay>
      </DndContext>
    </main>
  );
}
