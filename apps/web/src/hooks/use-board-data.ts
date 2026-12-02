'use client';

import { useEffect } from 'react';
import { useTaskStore } from '@/stores/task-store';

/** Loads the board once when the page mounts. */
export function useBoardData() {
  const fetchTasks = useTaskStore((state) => state.fetchTasks);
  const fetchUsers = useTaskStore((state) => state.fetchUsers);

  useEffect(() => {
    void fetchTasks();
    void fetchUsers();
  }, [fetchTasks, fetchUsers]);
}
