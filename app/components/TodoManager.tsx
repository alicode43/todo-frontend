"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createTodo, deleteTodo as deleteTodoApi, getTodos, updateTodo } from "@/lib/api";

type Todo = {
  id: string;
  title: string;
  description: string;
  status: "pending" | "completed";
};

type Profile = {
  id: string;
  name: string;
  email: string;
};

type Props = {
  profile: Profile;
};

function getStatusLabel(status: Todo["status"]) {
  return status === "completed" ? "Completed" : "Pending";
}

export default function TodoManager({ profile }: Props) {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit] = useState(6);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchTodos();
  }, [search, filter, page]);

  async function fetchTodos() {
    setError("");

    try {
      const data = await getTodos({
        page,
        limit,
        status: filter === "all" ? "all" : (filter === "completed" ? "completed" : "pending"),
        search,
      });

      setTodos(data.todos);
      setTotal(data.metadata.totalCount);
      setTotalPages(data.metadata.totalPages);
    } catch (err) {
      setError((err as Error).message || "Unable to load todos.");
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter a title for the todo.");
      return;
    }

    setIsSaving(true);
    try {
      await createTodo(title, description);
      setTitle("");
      setDescription("");
      setPage(1);
      fetchTodos();
    } catch (err) {
      setError((err as Error).message || "Failed to create todo.");
    } finally {
      setIsSaving(false);
    }
  }

  function startEditing(todo: Todo) {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditDescription(todo.description);
  }

  async function saveEdit(id: string) {
    if (!editTitle.trim()) {
      setError("Todo title cannot be empty.");
      return;
    }

    setError("");
    setIsSaving(true);
    try {
      await updateTodo(id, {
        title: editTitle,
        description: editDescription,
      });
      setEditingId(null);
      fetchTodos();
    } catch (err) {
      setError((err as Error).message || "Unable to update todo.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeTodo(id: string) {
    setError("");
    try {
      await deleteTodoApi(id);
      fetchTodos();
    } catch (err) {
      setError((err as Error).message || "Unable to delete todo.");
    }
  }

  async function toggleCompletion(todo: Todo) {
    setError("");

    try {
      await updateTodo(todo.id, {
        status: todo.status === "completed" ? "pending" : "completed",
      });
      fetchTodos();
    } catch (err) {
      const message = (err as Error).message || "Unable to update todo status.";
      setError(message);
      if (message.toLowerCase().includes("unauthorized")) {
        router.push("/login");
      }
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Welcome back</p>
            <h2 className="text-2xl font-semibold">{profile.name}&apos;s Todo List</h2>
          </div>
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Showing {todos.length} of {total} todos</p>
          </div>
        </div>

        <form className="grid gap-4" onSubmit={handleCreate}>
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="New todo title"
              className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-slate-500"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-2xl bg-slate-900 px-4 py-3 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Add Todo
            </button>
          </div>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional description"
            className="min-h-[90px] rounded-2xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-slate-500"
          />
        </form>
      </div>

      <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search todos..."
              className="w-full min-w-[220px] rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500"
            />
            <select
              value={filter}
              onChange={(event) => { setFilter(event.target.value); setPage(1); }}
              className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="text-sm text-slate-500">Page {page} of {totalPages}</div>
        </div>

        {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

        <div className="space-y-4">
          {todos.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              No todos match your filters. Add a new todo to get started.
            </div>
          ) : (
            todos.map((todo) => (
              <div key={todo.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompletion(todo)}
                      className={`rounded-full border px-3 py-1 text-sm ${todo.status === "completed" ? "border-emerald-500 bg-emerald-500/10 text-emerald-700" : "border-slate-300 text-slate-700"}`}
                    >
                      {getStatusLabel(todo.status)}
                    </button>
                    <div>
                      <h3 className={`text-xl font-semibold ${todo.status === "completed" ? "line-through text-slate-500" : "text-slate-900"}`}>{todo.title}</h3>
                      {todo.description ? <p className="mt-2 text-sm text-slate-600">{todo.description}</p> : null}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(todo)}
                      className="rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTodo(todo.id)}
                      className="rounded-2xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 transition hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {editingId === todo.id ? (
                  <div className="mt-4 space-y-3 rounded-3xl bg-white p-4">
                    <input
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500"
                    />
                    <textarea
                      value={editDescription}
                      onChange={(event) => setEditDescription(event.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500"
                      rows={3}
                    />
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => saveEdit(todo.id)}
                        className="rounded-2xl bg-slate-900 px-4 py-2 text-sm text-white transition hover:bg-slate-800"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-4 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
