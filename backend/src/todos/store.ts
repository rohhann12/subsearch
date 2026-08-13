const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

export type Priority = 'low' | 'medium' | 'high';

export interface Todo {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoInput {
  title: string;
  notes?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: string | null;
}

// Matches the location dataExtractor writes to inside the container, but stays
// usable when running `npm run dev` outside Docker.
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/app') ? '/app/data' : path.join(process.cwd(), 'data'));
const FILE = path.join(DATA_DIR, 'todos.json');

let todos: Todo[] | null = null;
// Serialises writes so two concurrent requests can't interleave file writes.
let writeQueue: Promise<void> = Promise.resolve();

function load(): Todo[] {
  if (todos) return todos;
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    const parsed = JSON.parse(raw);
    todos = Array.isArray(parsed) ? parsed : [];
  } catch (err: any) {
    if (err.code !== 'ENOENT') console.log(`Could not read ${FILE}, starting empty:`, err.message);
    todos = [];
  }
  return todos;
}

function persist(): Promise<void> {
  const snapshot = JSON.stringify(load(), null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, snapshot);
    await fs.promises.rename(tmp, FILE);
  }).catch((err: any) => {
    console.log('Failed to persist todos:', err.message);
  });
  return writeQueue;
}

export interface ListOptions {
  completed?: boolean;
  priority?: Priority;
  q?: string;
  sort?: 'createdAt' | 'dueDate' | 'priority';
  order?: 'asc' | 'desc';
}

const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2 };

async function listTodos(options: ListOptions = {}): Promise<Todo[]> {
  let items = load().slice();

  if (options.completed !== undefined) items = items.filter(t => t.completed === options.completed);
  if (options.priority) items = items.filter(t => t.priority === options.priority);
  if (options.q) {
    const needle = options.q.toLowerCase();
    items = items.filter(
      t => t.title.toLowerCase().includes(needle) || t.notes.toLowerCase().includes(needle)
    );
  }

  const sort = options.sort || 'createdAt';
  const direction = options.order === 'asc' ? 1 : -1;
  items.sort((a, b) => {
    if (sort === 'priority') return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * direction;
    if (sort === 'dueDate') {
      // Todos without a due date always sort last, whichever direction is asked for.
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate) * direction;
    }
    return a.createdAt.localeCompare(b.createdAt) * direction;
  });

  return items;
}

async function getTodo(id: string): Promise<Todo | null> {
  return load().find(t => t.id === id) || null;
}

async function createTodo(input: TodoInput): Promise<Todo> {
  const now = new Date().toISOString();
  const todo: Todo = {
    id: crypto.randomUUID(),
    title: input.title,
    notes: input.notes ?? '',
    completed: input.completed ?? false,
    priority: input.priority ?? 'medium',
    dueDate: input.dueDate ?? null,
    createdAt: now,
    updatedAt: now,
  };
  load().push(todo);
  await persist();
  return todo;
}

async function updateTodo(id: string, patch: Partial<TodoInput>): Promise<Todo | null> {
  const todo = load().find(t => t.id === id);
  if (!todo) return null;

  if (patch.title !== undefined) todo.title = patch.title;
  if (patch.notes !== undefined) todo.notes = patch.notes;
  if (patch.completed !== undefined) todo.completed = patch.completed;
  if (patch.priority !== undefined) todo.priority = patch.priority;
  if (patch.dueDate !== undefined) todo.dueDate = patch.dueDate;
  todo.updatedAt = new Date().toISOString();

  await persist();
  return todo;
}

async function toggleTodo(id: string): Promise<Todo | null> {
  const todo = load().find(t => t.id === id);
  if (!todo) return null;
  return await updateTodo(id, { completed: !todo.completed });
}

async function deleteTodo(id: string): Promise<boolean> {
  const items = load();
  const index = items.findIndex(t => t.id === id);
  if (index === -1) return false;
  items.splice(index, 1);
  await persist();
  return true;
}

async function clearCompleted(): Promise<number> {
  const items = load();
  const remaining = items.filter(t => !t.completed);
  const removed = items.length - remaining.length;
  if (!removed) return 0;
  items.length = 0;
  items.push(...remaining);
  await persist();
  return removed;
}

async function statsTodos(): Promise<{ total: number; completed: number; active: number; overdue: number }> {
  const items = load();
  const now = new Date().toISOString();
  return {
    total: items.length,
    completed: items.filter(t => t.completed).length,
    active: items.filter(t => !t.completed).length,
    overdue: items.filter(t => !t.completed && t.dueDate && t.dueDate < now).length,
  };
}

module.exports = {
  listTodos,
  getTodo,
  createTodo,
  updateTodo,
  toggleTodo,
  deleteTodo,
  clearCompleted,
  statsTodos,
};
