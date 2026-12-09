import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

export type Todo = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};

const FILE = path.join(process.cwd(), "data", "todos.json");

// Serialize read-modify-write cycles so concurrent requests don't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const result = queue.then(fn);
  queue = result.catch(() => {});
  return result;
}

async function readAll(): Promise<Todo[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Todo[];
  } catch {
    return [];
  }
}

async function writeAll(todos: Todo[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(todos, null, 2));
}

export async function listTodos() {
  return readAll();
}

export function createTodo(title: string) {
  return locked(async () => {
    const todos = await readAll();
    const todo: Todo = {
      id: randomUUID(),
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    todos.push(todo);
    await writeAll(todos);
    return todo;
  });
}

export async function getTodo(id: string) {
  return (await readAll()).find((t) => t.id === id) ?? null;
}

export function updateTodo(
  id: string,
  patch: Partial<Pick<Todo, "title" | "completed">>,
) {
  return locked(async () => {
    const todos = await readAll();
    const todo = todos.find((t) => t.id === id);
    if (!todo) return null;
    if (patch.title !== undefined) todo.title = patch.title;
    if (patch.completed !== undefined) todo.completed = patch.completed;
    await writeAll(todos);
    return todo;
  });
}

export function deleteTodo(id: string) {
  return locked(async () => {
    const todos = await readAll();
    const next = todos.filter((t) => t.id !== id);
    if (next.length === todos.length) return false;
    await writeAll(next);
    return true;
  });
}
