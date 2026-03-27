import type { Task } from '@/types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TaskItem({ task, onToggle, onDelete }: TaskItemProps) {
  return (
    <div
      className={`flex items-center justify-between p-4 rounded-lg shadow-sm border ${
        task.isUrgent
          ? 'border-red-500 bg-red-50 dark:bg-red-950/30'
          : 'border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-600'
      } mb-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition`}
    >
      <div className="flex items-center gap-3 flex-1">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 dark:bg-gray-700"
        />
        <div className="flex-1">
          <span className={`block ${task.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-gray-200'}`}>
            {task.title}
          </span>
          {task.deadline && (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Deadline: {task.deadline.toLocaleDateString('uk-UA')}
            </span>
          )}
        </div>
      </div>
      {task.isUrgent && (
        <span className="text-xs font-bold text-red-600 dark:text-red-400 px-2 py-1 bg-red-100 dark:bg-red-900/50 rounded">
          URGENT
        </span>
      )}
      <button
        onClick={() => onDelete(task.id)}
        className="text-red-500 hover:text-red-700 font-medium px-3 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 transition ml-2"
      >
        Delete
      </button>
    </div>
  );
}