import Dexie, { type Table } from 'dexie';
import type { Task } from '@/types';

export class TodoDatabase extends Dexie {
  tasks!: Table<Task, string>; // id — string (uuid)

  constructor() {
    super('TodoDatabase');
    this.version(1).stores({
      tasks: 'id, completed, createdAt', // індекси для швидких запитів
    });
  }
}

export const db = new TodoDatabase();