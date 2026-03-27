import Dexie from 'dexie';
import type { Task } from '@/types'; // або '../types/index' — має бути зеленим

export interface SyncOperation {
  type: 'add' | 'toggle' | 'delete';
  taskId: string;
  data?: Partial<Task>;
  timestamp: number;
}

const queueDb = new Dexie('SyncQueue');
queueDb.version(1).stores({
  queue: '++id, timestamp',
});

export const syncQueue = {
  async add(operation: SyncOperation) {
    await queueDb.table('queue').add(operation);
  },

  async getAll() {
    return queueDb.table('queue').orderBy('timestamp').toArray();
  },

  async clear() {
    await queueDb.table('queue').clear();
  },

  async remove(id: number) {
    await queueDb.table('queue').delete(id);
  },
};