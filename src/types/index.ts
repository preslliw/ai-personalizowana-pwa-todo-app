export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  deadline?: Date | null;
  isUrgent?: boolean;
  clientId?: string; // ← новий унікальний ключ для уникнення дублів
}