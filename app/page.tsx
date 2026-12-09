"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Todo } from "@/lib/todos";
import ThemeToggle from "@/components/ThemeToggle";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? null : await res.json()) as T;
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    api<Todo[]>("/api/todos")
      .then(setTodos)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function run(fn: () => Promise<void>) {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const addTodo = (e: FormEvent) => {
    e.preventDefault();
    const text = title.trim();
    if (!text) return;
    setTitle("");
    run(async () => {
      try {
        const todo = await api<Todo>("/api/todos", {
          method: "POST",
          body: JSON.stringify({ title: text }),
        });
        setTodos((t) => [...t, todo]);
      } catch (err) {
        setTitle((current) => current || text);
        throw err;
      }
    });
  };

  const patchTodo = (id: string, patch: Partial<Todo>) =>
    run(async () => {
      const updated = await api<Todo>(`/api/todos/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setTodos((t) => t.map((x) => (x.id === id ? updated : x)));
    });

  const removeTodo = (id: string) =>
    run(async () => {
      await api(`/api/todos/${id}`, { method: "DELETE" });
      setTodos((t) => t.filter((x) => x.id !== id));
    });

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingId || !editTitle.trim()) return;
    await patchTodo(editingId, { title: editTitle });
    setEditingId(null);
  };

  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <main className="container">
      <header className="header">
        <h1>Todos</h1>
        <ThemeToggle />
      </header>

      <form onSubmit={addTodo} className="row add-form">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New todo"
        />
        <button type="submit" disabled={!title.trim()}>
          Add
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : todos.length === 0 ? (
        <p className="muted">No todos yet. Add one above.</p>
      ) : (
        <ul className="list">
          {todos.map((todo) => (
            <li key={todo.id} className="item">
              {editingId === todo.id ? (
                <form onSubmit={saveEdit} className="row grow">
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
                    aria-label="Edit todo"
                    autoFocus
                  />
                  <button type="submit">Save</button>
                  <button type="button" className="ghost" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <label className="grow check">
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      onChange={() => patchTodo(todo.id, { completed: !todo.completed })}
                    />
                    <span className={todo.completed ? "done" : ""}>{todo.title}</span>
                  </label>
                  <button
                    className="ghost"
                    onClick={() => {
                      setEditingId(todo.id);
                      setEditTitle(todo.title);
                    }}
                  >
                    Edit
                  </button>
                  <button className="danger" onClick={() => removeTodo(todo.id)}>
                    Delete
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {todos.length > 0 && (
        <p className="muted">
          {remaining} of {todos.length} remaining
        </p>
      )}
    </main>
  );
}
