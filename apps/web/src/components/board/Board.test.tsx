import { fireEvent, render, screen } from '@testing-library/react';
import type { Task, User } from '@kanban/shared';
import { tasksApi, usersApi } from '@/lib/api';
import { useTaskStore } from '@/stores/task-store';
import { Board } from './Board';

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

const TASKS: Task[] = [
  {
    id: 'task-todo',
    title: 'Préparer la démo',
    description: 'Présenter le tableau',
    status: 'TODO',
    priority: 'HIGH',
    assigneeId: ALICE.id,
    assignee: ALICE,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'task-progress',
    title: 'Corriger le bug',
    description: null,
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    assigneeId: null,
    assignee: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'task-done',
    title: 'Livrer la version',
    description: null,
    status: 'DONE',
    priority: 'LOW',
    assigneeId: BOB.id,
    assignee: BOB,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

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

describe('Board', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    resetStore();
    jest.spyOn(tasksApi, 'list').mockResolvedValue(TASKS);
    jest.spyOn(tasksApi, 'create').mockResolvedValue(TASKS[0]);
    jest.spyOn(usersApi, 'list').mockResolvedValue([ALICE, BOB]);
  });

  it('renders the three columns with their counts and task content', async () => {
    render(<Board />);

    expect(await screen.findByText('Préparer la démo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'À faire' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'En cours' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Terminé' })).toBeInTheDocument();

    expect(screen.getByLabelText('1 tâche dans la colonne À faire')).toHaveTextContent('1');
    expect(screen.getByLabelText('1 tâche dans la colonne En cours')).toHaveTextContent('1');
    expect(screen.getByLabelText('1 tâche dans la colonne Terminé')).toHaveTextContent('1');

    expect(screen.getByText('Présenter le tableau')).toBeInTheDocument();
    expect(screen.getAllByText('Haute').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Alice Martin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bob Durand').length).toBeGreaterThan(0);
  });

  it('filters the cards by title and by assigned user', async () => {
    render(<Board />);
    await screen.findByText('Préparer la démo');

    fireEvent.change(screen.getByLabelText('Rechercher par titre'), {
      target: { value: 'bug' },
    });

    expect(screen.getByText('Corriger le bug')).toBeInTheDocument();
    expect(screen.queryByText('Préparer la démo')).not.toBeInTheDocument();
    expect(screen.getByLabelText('0 tâche dans la colonne À faire')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Rechercher par titre'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText('Filtrer par personne assignée'), {
      target: { value: ALICE.id },
    });

    expect(screen.getByText('Préparer la démo')).toBeInTheDocument();
    expect(screen.queryByText('Corriger le bug')).not.toBeInTheDocument();
    expect(screen.queryByText('Livrer la version')).not.toBeInTheDocument();
  });

  it('shows the empty state when no task exists', async () => {
    jest.spyOn(tasksApi, 'list').mockResolvedValue([]);
    jest.spyOn(usersApi, 'list').mockResolvedValue([]);

    render(<Board />);

    expect(await screen.findByText('Aucune tâche pour le moment')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer une tâche' })).toBeInTheDocument();
  });

  it('opens the creation form and validates the title on the client', async () => {
    render(<Board />);
    await screen.findByText('Préparer la démo');

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle tâche' }));

    expect(screen.getByRole('dialog', { name: 'Nouvelle tâche' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Créer la tâche' }));

    expect(screen.getByText('Le titre est obligatoire.')).toBeInTheDocument();
    expect(tasksApi.create).not.toHaveBeenCalled();
  });
});
