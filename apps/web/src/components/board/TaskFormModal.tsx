'use client';

import {
  DEFAULT_TASK_PRIORITY,
  TASK_PRIORITIES,
  type Task,
  type TaskPriority,
  type User,
} from '@kanban/shared';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Field, inputClassName } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PRIORITY_META } from '@/constants/task-display';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateTaskForm,
  type TaskFormErrors,
  type TaskFormValues,
} from '@/lib/task-form';

interface TaskFormModalProps {
  mode: 'create' | 'edit';
  task?: Task;
  users: User[];
  error: string | null;
  onClose: () => void;
  onClearError: () => void;
  onSubmit: (values: TaskFormValues) => Promise<void>;
}

interface FormState {
  title: string;
  description: string;
  priority: TaskPriority;
  assigneeId: string;
}

function getInitialState(task?: Task): FormState {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? DEFAULT_TASK_PRIORITY,
    assigneeId: task?.assigneeId ?? '',
  };
}

export function TaskFormModal({
  mode,
  task,
  users,
  error,
  onClose,
  onClearError,
  onSubmit,
}: TaskFormModalProps) {
  const formId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const priorityId = useId();
  const assigneeId = useId();

  const [form, setForm] = useState<FormState>(() => getInitialState(task));
  const [fieldErrors, setFieldErrors] = useState<TaskFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
    onClearError();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const values: TaskFormValues = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      assigneeId: form.assigneeId || null,
    };

    const errors = validateTaskForm(values);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await onSubmit(values);
    } catch {
      // The store exposes the error; keep the dialog open with the user's input.
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      title={mode === 'create' ? 'Nouvelle tâche' : 'Modifier la tâche'}
      description={
        mode === 'create'
          ? 'La tâche sera ajoutée dans la colonne « À faire ».'
          : 'Mettez à jour les informations de la tâche.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button type="submit" form={formId} isLoading={isSubmitting}>
            {mode === 'create' ? 'Créer la tâche' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? <ErrorAlert title="Enregistrement impossible" message={error} /> : null}

        <Field id={titleId} label="Titre" required error={fieldErrors.title}>
          <input
            id={titleId}
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
            maxLength={TITLE_MAX_LENGTH}
            autoFocus
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? `${titleId}-error` : undefined}
            placeholder="Ex. Préparer la démonstration client"
            className={inputClassName(Boolean(fieldErrors.title))}
          />
        </Field>

        <Field
          id={descriptionId}
          label="Description"
          error={fieldErrors.description}
          hint="Optionnelle, 1000 caractères maximum."
        >
          <textarea
            id={descriptionId}
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={3}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={fieldErrors.description ? `${descriptionId}-error` : undefined}
            placeholder="Ajoutez quelques détails utiles…"
            className={inputClassName(Boolean(fieldErrors.description))}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={priorityId} label="Priorité" error={fieldErrors.priority}>
            <select
              id={priorityId}
              value={form.priority}
              onChange={(event) => updateField('priority', event.target.value as TaskPriority)}
              className={inputClassName(Boolean(fieldErrors.priority))}
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_META[priority].label}
                </option>
              ))}
            </select>
          </Field>

          <Field id={assigneeId} label="Assignée à">
            <select
              id={assigneeId}
              value={form.assigneeId}
              onChange={(event) => updateField('assigneeId', event.target.value)}
              className={inputClassName()}
            >
              <option value="">Non assignée</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
