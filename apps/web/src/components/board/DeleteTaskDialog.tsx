'use client';

import type { Task } from '@kanban/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Modal } from '@/components/ui/Modal';

interface DeleteTaskDialogProps {
  task: Task;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteTaskDialog({ task, error, onClose, onConfirm }: DeleteTaskDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirm() {
    if (isDeleting) {
      return;
    }

    setIsDeleting(true);

    try {
      await onConfirm();
    } catch {
      // The store exposes the error; keep the dialog open.
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      title="Supprimer la tâche"
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isDeleting} autoFocus>
            Annuler
          </Button>
          <Button variant="danger" onClick={() => void handleConfirm()} isLoading={isDeleting}>
            Supprimer
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-slate-600">
        Voulez-vous vraiment supprimer la tâche{' '}
        <strong className="font-semibold text-slate-900">« {task.title} »</strong> ? Cette action
        est définitive.
      </p>

      {error ? (
        <div className="mt-4">
          <ErrorAlert title="Suppression impossible" message={error} />
        </div>
      ) : null}
    </Modal>
  );
}
