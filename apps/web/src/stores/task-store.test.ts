import type { Task, User } from '@kanban/shared';
import { tasksApi, usersApi } from '@/lib/api';
import { selectFilteredTasks, useTaskStore } from './task-store';

const ALICE: User = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Alice Martin',
  email: 'alice.martin@example.com',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const BOB: User = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Bob Durand',
  email: 'bob.durand@example.com',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const DEMO_TASK: Task = {
  id: '22222222-2222-4222-8222-222222222222',
  title: 'Préparer la démo',
  description: 'Présenter le tableau',
  status: 'TODO',
  priority: 'HIGH',
  assigneeId: ALICE.id,
  assignee: ALICE,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function resetStore() {
  useTaskStore.setState({
    tasks: [],
    users: [],
    loadState: 'idle',
    error: null,
    filters: { search: '', assigneeId: null },
    dialog: null,
    pendingMoves: {},
    pendingAssignments: {},
  });
}

describe('useTaskStore', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    resetStore();
  });

  it('loads the tasks and marks the board as ready', async () => {
    jest.spyOn(tasksApi, 'list').mockResolvedValue([DEMO_TASK]);

    await useTaskStore.getState().fetchTasks();

    expect(useTaskStore.getState().tasks).toEqual([DEMO_TASK]);
    expect(useTaskStore.getState().loadState).toBe('ready');
    expect(useTaskStore.getState().error).toBeNull();
  });

  it('exposes an error state when the tasks cannot be loaded', async () => {
    jest.spyOn(tasksApi, 'list').mockRejectedValue(new Error('network down'));

    await useTaskStore.getState().fetchTasks();

    expect(useTaskStore.getState().loadState).toBe('error');
    expect(useTaskStore.getState().error).toBe('Impossible de charger le tableau.');
  });

  it('loads the team members separately', async () => {
    jest.spyOn(usersApi, 'list').mockResolvedValue([ALICE, BOB]);

    await useTaskStore.getState().fetchUsers();

    expect(useTaskStore.getState().users).toEqual([ALICE, BOB]);
  });

  it('prepends a created task and forwards the payload', async () => {
    const created: Task = { ...DEMO_TASK, id: 'created-task' };
    jest.spyOn(tasksApi, 'create').mockResolvedValue(created);

    await useTaskStore.getState().addTask({ title: 'Préparer la démo' });

    expect(tasksApi.create).toHaveBeenCalledWith({ title: 'Préparer la démo' });
    expect(useTaskStore.getState().tasks).toEqual([created]);
  });

  it('moves a task optimistically and confirms the server response', async () => {
    useTaskStore.setState({ tasks: [DEMO_TASK], loadState: 'ready' });
    const updated: Task = {
      ...DEMO_TASK,
      status: 'DONE',
      updatedAt: '2026-12-01T12:00:00.000Z',
    };
    jest.spyOn(tasksApi, 'update').mockResolvedValue(updated);

    const request = useTaskStore.getState().moveTask(DEMO_TASK.id, 'DONE');

    // The UI has already moved the card, before the request resolves.
    expect(useTaskStore.getState().tasks[0]?.status).toBe('DONE');
    expect(useTaskStore.getState().pendingMoves[DEMO_TASK.id]).toBe(true);

    await request;

    expect(useTaskStore.getState().tasks[0]).toEqual(updated);
    expect(useTaskStore.getState().pendingMoves).toEqual({});
    expect(tasksApi.update).toHaveBeenCalledWith(DEMO_TASK.id, { status: 'DONE' });
  });

  it('rolls the status back when the optimistic update fails', async () => {
    useTaskStore.setState({ tasks: [DEMO_TASK], loadState: 'ready' });
    jest.spyOn(tasksApi, 'update').mockRejectedValue(new Error('network down'));

    const request = useTaskStore.getState().moveTask(DEMO_TASK.id, 'DONE');

    expect(useTaskStore.getState().tasks[0]?.status).toBe('DONE');

    await request;

    expect(useTaskStore.getState().tasks[0]?.status).toBe('TODO');
    expect(useTaskStore.getState().pendingMoves).toEqual({});
    expect(useTaskStore.getState().error).toBe(
      'Impossible de changer le statut. La modification a été annulée.',
    );
  });

  it('assigns a task through the shared partial update route', async () => {
    useTaskStore.setState({ tasks: [DEMO_TASK], loadState: 'ready' });
    const assigned: Task = { ...DEMO_TASK, assigneeId: BOB.id, assignee: BOB };
    jest.spyOn(tasksApi, 'update').mockResolvedValue(assigned);

    await useTaskStore.getState().assignTask(DEMO_TASK.id, BOB.id);

    expect(tasksApi.update).toHaveBeenCalledWith(DEMO_TASK.id, { assigneeId: BOB.id });
    expect(useTaskStore.getState().tasks[0]?.assignee).toEqual(BOB);
  });

  it('removes a task after the API confirms the deletion', async () => {
    useTaskStore.setState({ tasks: [DEMO_TASK], loadState: 'ready' });
    jest.spyOn(tasksApi, 'remove').mockResolvedValue(undefined);

    await useTaskStore.getState().deleteTask(DEMO_TASK.id);

    expect(tasksApi.remove).toHaveBeenCalledWith(DEMO_TASK.id);
    expect(useTaskStore.getState().tasks).toEqual([]);
  });

  it('derives the filtered tasks from the title and the assignee', () => {
    const other: Task = {
      ...DEMO_TASK,
      id: 'other-task',
      title: 'Corriger le bug',
      status: 'IN_PROGRESS',
      assigneeId: null,
      assignee: null,
    };

    useTaskStore.setState({ tasks: [DEMO_TASK, other] });

    useTaskStore.getState().setSearch('démo');
    expect(selectFilteredTasks(useTaskStore.getState())).toEqual([DEMO_TASK]);

    useTaskStore.getState().setSearch('');
    useTaskStore.getState().setAssigneeFilter(ALICE.id);
    expect(selectFilteredTasks(useTaskStore.getState())).toEqual([DEMO_TASK]);
  });
});
