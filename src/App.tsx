import { useState, useEffect } from 'react';
import type { Task } from '@/types';
import { TaskItem } from './components/TaskItem';
import { v4 as uuidv4 } from 'uuid';
import { db } from './db';
import { Auth } from './components/Auth';
import type { User } from 'firebase/auth';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
} from 'firebase/firestore';
import { firestoreDb } from './firebase';

type FilterType = 'all' | 'pending' | 'completed';

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');
  const [deadline, setDeadline] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('theme') as 'light' | 'dark') || 'light'
  );
  const isLoggedIn = !!user && !!user.uid;
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);


const syncLocalToCloud = async () => {
  if (!isLoggedIn || !user?.uid) return;

  try {
    const localTasks = await db.tasks.toArray();

    if (localTasks.length === 0) return;

    console.log(`Synchronizing${localTasks.length} local tasks`);

    for (const task of localTasks) {
      const q = query(
        collection(firestoreDb, 'tasks'),
        where('uid', '==', user.uid),
        where('title', '==', task.title)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        await addDoc(collection(firestoreDb, 'tasks'), {
          title: task.title,
          completed: task.completed,
          createdAt: task.createdAt,
          deadline: task.deadline,
          isUrgent: task.isUrgent ?? false,
          uid: user.uid,
        });
        console.log(`Added task: ${task.title}`);
      }
    }

    await db.tasks.clear();
    console.log('Local database cleared');
  } catch (error) {
    console.error('Error during sync:', error);
  }
};

  // Завантаження задач + синхронізація
 useEffect(() => {
  const handleOnline = () => {
    if (isLoggedIn && user?.uid) {
      syncLocalToCloud();
    }
  };

  window.addEventListener('online', handleOnline);

  if (isLoggedIn && user?.uid) {
    const q = query(
      collection(firestoreDb, 'tasks'),
      where('uid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fbTasks: Task[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          completed: data.completed,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          deadline: data.deadline?.toDate ? data.deadline.toDate() : null,
          isUrgent: data.isUrgent ?? false,
        };
      });

      setTasks(fbTasks.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
    });

    syncLocalToCloud();

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
    };
  } else {
    const loadLocal = async () => {
      const all = await db.tasks.orderBy('createdAt').reverse().toArray();
      setTasks(all);
    };
    loadLocal();
  }

  return () => window.removeEventListener('online', handleOnline);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [isLoggedIn, user?.uid]);

  const addTask = async () => {
    if (!newTask.trim()) return;

    const task: Task = {
      id: uuidv4(),
      title: newTask.trim(),
      completed: false,
      createdAt: new Date(),
      deadline: deadline ? new Date(deadline) : null,
      isUrgent,
    };

    try {
      await db.tasks.add(task);
      setTasks(prev => [task, ...prev]);

      if (isLoggedIn && user?.uid) {
        const docRef = await addDoc(collection(firestoreDb, 'tasks'), {
          ...task,
          uid: user.uid,
        });
        await db.tasks.update(task.id, { id: docRef.id });
      }

      setNewTask('');
      setDeadline('');
      setIsUrgent(false);
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const newCompleted = !task.completed;

    try {
      await db.tasks.update(id, { completed: newCompleted });
      setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: newCompleted } : t));

      if (isLoggedIn && user?.uid) {
        const taskRef = doc(firestoreDb, 'tasks', id);
        await updateDoc(taskRef, { completed: newCompleted });
      }
    } catch (error) {
      console.error('Error toggling task:', error);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await db.tasks.delete(id);
      setTasks(prev => prev.filter(t => t.id !== id));

      if (isLoggedIn && user?.uid) {
        await deleteDoc(doc(firestoreDb, 'tasks', id));
      }
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'pending') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  const generateAISuggestions = async () => {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

  if (!apiKey) {
    setAiError("APi key for OpenRouter not set");
    return;
  }

  if (!navigator.onLine) {
    setAiError("AI works only online");
    return;
  }

  setAiLoading(true);
  setAiError(null);
  setAiSuggestions([]);

  const recent = tasks
    .filter(t => !t.completed)
    .slice(-10)
    .map(t => t.title)
    .reverse();

  if (recent.length < 2) {
    setAiSuggestions(["Add at least 2-3 tasks so I can suggest something useful"]);
    setAiLoading(false);
    return;
  }
const prompt = `
Suggest 1-2 new useful tasks based on the unfinished tasks below.
Respond ONLY with the task titles, one per line, no explanations, no numbers, no intro, no reasoning.

Unfinished tasks:
${recent.join('\n')}

New tasks:`;

try {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": window.location.origin,
      "X-Title": "AI Todo App",
    },
    body: JSON.stringify({
      model: "openrouter/free",  // або "openrouter/free"
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 60,  // обмежуємо довжину, щоб не давала довгі пояснення
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  console.log("Full response from OpenRouter:", JSON.stringify(data, null, 2));

  const text = data.choices?.[0]?.message?.content?.trim() || "";
  console.log("Raw response from model:", text);

  let suggestions = text
    .split("\n")
    .map((line: string) => line.trim())
    .filter((line: string) => {
      return (
        line.length > 3 &&
        line.length < 80 &&
        !line.toLowerCase().includes("hmm") &&
        !line.toLowerCase().includes("let's") &&
        !line.toLowerCase().includes("considering") &&
        !line.toLowerCase().includes("reasoning") &&
        !line.toLowerCase().includes("alright") &&
        !line.startsWith("The user") &&
        !line.startsWith("Based on")
      );
    })
    .slice(0, 2);

  if (suggestions.length === 0) {
    suggestions = ["No new ideas right now — add more tasks!"];
  }

  setAiSuggestions(suggestions);
} catch (err) {
  console.error("AI error:", err);
  setAiError("Failed to generate suggestions. Try again later.");
} finally {
  setAiLoading(false);
}
};

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark'
        ? 'bg-gray-900 text-gray-100'
        : 'bg-gradient-to-br from-emerald-50 to-teal-50 text-gray-900'
    }`}>
      <div className="w-full max-w-2xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              theme === 'light'
                ? 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                : 'bg-gray-700 hover:bg-gray-600 text-gray-100'
            }`}
          >
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>

          <Auth onUserChange={setUser} />
        </div>

        <h1 className="text-4xl font-bold text-center mb-8">
          AI Todo PWA
        </h1>

        <div className={`rounded-2xl shadow-xl p-6 mb-8 transition-colors ${
          theme === 'light'
            ? 'bg-white border border-gray-200'
            : 'bg-gray-800 border border-gray-700'
        }`}>
          <div className="flex flex-col gap-4">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              placeholder="New task..."
              className={`px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                theme === 'light'
                  ? 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  : 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400'
              }`}
            />

            <div className="flex gap-4 flex-wrap">
              <div className="flex-1">
                <label className={`block text-sm mb-1 ${
                  theme === 'light' ? 'text-gray-600' : 'text-gray-400'
                }`}>
                  Deadline (optional)
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg ${
                    theme === 'light'
                      ? 'bg-white border-gray-300 text-gray-900'
                      : 'bg-gray-700 border-gray-600 text-gray-100'
                  }`}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="urgent"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                />
                <label htmlFor="urgent" className={`font-medium ${
                  theme === 'light' ? 'text-red-600' : 'text-red-400'
                }`}>
                  Urgent
                </label>
              </div>
            </div>

            <button
              onClick={addTask}
              className="px-6 py-3 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition shadow-md"
            >
              Add
            </button>
          </div>
        </div>

        <div className="flex gap-3 mb-6 justify-center flex-wrap">
          {['all', 'pending', 'completed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as FilterType)}
              className={`px-5 py-2 rounded-full transition ${
                filter === f
                  ? 'bg-emerald-600 text-white'
                  : theme === 'light'
                    ? 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                    : 'bg-gray-700 hover:bg-gray-600 text-gray-100'
              }`}
            >
              {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : 'Completed'}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredTasks.length === 0 ? (
            <p className={`text-center py-10 ${
              theme === 'light' ? 'text-gray-500' : 'text-gray-400'
            }`}>
              {filter === 'all' ? 'No tasks yet. Add your first one!' : `No ${filter === 'pending' ? 'pending' : 'completed'} tasks`}
            </p>
          ) : (
            filteredTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                onDelete={deleteTask}
              />
            ))
          )}
        </div>

                {/* AI пропозиції */}
        <div className="mb-8 text-center">
          <button
            onClick={generateAISuggestions}
            disabled={aiLoading || tasks.filter(t => !t.completed).length < 2 || !navigator.onLine}
            className={`px-6 py-3 rounded-xl font-medium shadow-md transition-all w-full sm:w-auto ${
              aiLoading || tasks.filter(t => !t.completed).length < 2 || !navigator.onLine
                ? 'bg-gray-400 text-gray-700 cursor-not-allowed'
                : 'bg-violet-600 hover:bg-violet-700 text-white'
            }`}
          >
            {aiLoading ? 'Generating suggestions...' : 'Get AI Ideas ✨'}
          </button>

          {aiError && (
            <p className="mt-3 text-red-600 dark:text-red-400 font-medium">
              {aiError}
            </p>
          )}

          {aiSuggestions.length > 0 && (
  <div className={`mt-6 p-6 rounded-2xl border shadow-inner ${
    theme === 'light' ? 'bg-violet-50 border-violet-200' : 'bg-violet-950/40 border-violet-800/50'
  }`}>
    <h4 className="text-lg font-bold mb-4 text-violet-800 dark:text-violet-300">
      AI Suggestions
    </h4>
    <div className="space-y-4">
      {aiSuggestions.map((suggestion, index) => (
        <div
          key={index}
          className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl ${
            theme === 'light' ? 'bg-white border border-gray-200' : 'bg-gray-800 border border-gray-700'
          } shadow-sm`}
        >
          <p className="flex-1 text-left leading-relaxed">
            {suggestion}
          </p>
          <button
            onClick={() => {
              const newId = uuidv4();
              const newTaskObj = {
                id: newId,
                title: suggestion,
                completed: false,
                createdAt: new Date(),
                deadline: null,
                isUrgent: false,
              };

              db.tasks.add(newTaskObj);
              setTasks(prev => [newTaskObj, ...prev]);

              if (isLoggedIn && user?.uid) {
                addDoc(collection(firestoreDb, 'tasks'), {
                  ...newTaskObj,
                  uid: user.uid,
                });
              }

              // Зникає пропозиція
              setAiSuggestions(prev => prev.filter((_, i) => i !== index));
            }}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition min-w-[140px]"
          >
            Add to list
          </button>
        </div>
      ))}
    </div>
  </div>
)}
        </div>

        {tasks.length > 0 && (
          <p className={`text-center mt-6 ${
            theme === 'light' ? 'text-gray-600' : 'text-gray-400'
          }`}>
            Completed {tasks.filter((t) => t.completed).length} of {tasks.length} tasks
          </p>
        )}
      </div>
    </div>
  );
}

export default App;