const express = require('express');
const store = require('./store');

import type { ListOptions, Priority, TodoInput } from './store';

const PRIORITIES = ['low', 'medium', 'high'];
const SORT_FIELDS = ['createdAt', 'dueDate', 'priority'];
const TITLE_MAX = 500;
const NOTES_MAX = 5000;

interface Validated {
  errors: string[];
  value: Partial<TodoInput>;
}

// Validates the writable todo fields. `partial` skips the required-title check
// so the same rules cover both POST and PATCH.
function validateBody(body: any, partial: boolean): Validated {
  const errors: string[] = [];
  const value: Partial<TodoInput> = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['body must be a JSON object'], value };
  }

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('title must be a non-empty string');
    } else if (body.title.trim().length > TITLE_MAX) {
      errors.push(`title must be at most ${TITLE_MAX} characters`);
    } else {
      value.title = body.title.trim();
    }
  } else if (!partial) {
    errors.push('title is required');
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== 'string') errors.push('notes must be a string');
    else if (body.notes.length > NOTES_MAX) errors.push(`notes must be at most ${NOTES_MAX} characters`);
    else value.notes = body.notes;
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== 'boolean') errors.push('completed must be a boolean');
    else value.completed = body.completed;
  }

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) errors.push(`priority must be one of ${PRIORITIES.join(', ')}`);
    else value.priority = body.priority as Priority;
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') {
      value.dueDate = null;
    } else if (typeof body.dueDate !== 'string' || isNaN(Date.parse(body.dueDate))) {
      errors.push('dueDate must be an ISO date string or null');
    } else {
      value.dueDate = new Date(body.dueDate).toISOString();
    }
  }

  return { errors, value };
}

function parseListQuery(query: any): { errors: string[]; options: ListOptions } {
  const errors: string[] = [];
  const options: ListOptions = {};

  if (query.completed !== undefined) {
    if (query.completed === 'true') options.completed = true;
    else if (query.completed === 'false') options.completed = false;
    else errors.push('completed must be true or false');
  }

  if (query.priority !== undefined) {
    if (!PRIORITIES.includes(query.priority)) errors.push(`priority must be one of ${PRIORITIES.join(', ')}`);
    else options.priority = query.priority;
  }

  if (query.q !== undefined) {
    if (typeof query.q !== 'string') errors.push('q must be a string');
    else options.q = query.q;
  }

  if (query.sort !== undefined) {
    if (!SORT_FIELDS.includes(query.sort)) errors.push(`sort must be one of ${SORT_FIELDS.join(', ')}`);
    else options.sort = query.sort;
  }

  if (query.order !== undefined) {
    if (query.order !== 'asc' && query.order !== 'desc') errors.push('order must be asc or desc');
    else options.order = query.order;
  }

  return { errors, options };
}

const router = express.Router();

router.get('/', async (req: any, res: any) => {
  const { errors, options } = parseListQuery(req.query);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  try {
    const todos = await store.listTodos(options);
    res.json({ todos, count: todos.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', async (req: any, res: any) => {
  try {
    res.json(await store.statsTodos());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req: any, res: any) => {
  const { errors, value } = validateBody(req.body, false);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  try {
    const todo = await store.createTodo(value as TodoInput);
    res.status(201).json({ todo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Placed before /:id so "completed" isn't treated as an id.
router.delete('/completed', async (req: any, res: any) => {
  try {
    res.json({ deleted: await store.clearCompleted() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req: any, res: any) => {
  try {
    const todo = await store.getTodo(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    res.json({ todo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req: any, res: any) => {
  const { errors, value } = validateBody(req.body, true);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  if (!Object.keys(value).length) {
    return res.status(400).json({ error: 'no updatable fields provided' });
  }

  try {
    const todo = await store.updateTodo(req.params.id, value);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    res.json({ todo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/toggle', async (req: any, res: any) => {
  try {
    const todo = await store.toggleTodo(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    res.json({ todo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req: any, res: any) => {
  try {
    const deleted = await store.deleteTodo(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Todo not found' });
    res.status(204).send();
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { todosRouter: router };
