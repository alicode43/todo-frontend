import { randomUUID } from "crypto";

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
};

export type Todo = {
  id: string;
  userId: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
};

export type Session = {
  token: string;
  userId: string;
  expiresAt: number;
};

export const TOKEN_NAME = "todo_token";
const SESSION_TTL = 1000 * 60 * 60 * 24;

const users: User[] = [];
const todos: Todo[] = [];
const sessions = new Map<string, Session>();

export function findUserByEmail(email: string) {
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export function createUser(name: string, email: string, password: string) {
  const user: User = {
    id: randomUUID(),
    name,
    email,
    password,
  };
  users.push(user);
  return user;
}

export function createSession(userId: string) {
  const token = randomUUID();
  const expiresAt = Date.now() + SESSION_TTL;
  sessions.set(token, { token, userId, expiresAt });
  return { token, expiresAt };
}

export function getSession(token?: string) {
  if (!token) {
    return null;
  }

  const session = sessions.get(token);
  if (!session) {
    return null;
  }

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  return session;
}

export function getUserByToken(token?: string) {
  const session = getSession(token);
  if (!session) {
    return null;
  }

  return users.find((user) => user.id === session.userId) ?? null;
}

export function invalidateSession(token?: string) {
  if (!token) {
    return;
  }

  sessions.delete(token);
}

export function getTodosForUser(userId: string) {
  return todos
    .filter((todo) => todo.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createTodo(userId: string, title: string, description: string) {
  const todo: Todo = {
    id: randomUUID(),
    userId,
    title,
    description,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  todos.push(todo);
  return todo;
}

export function updateTodo(
  userId: string,
  id: string,
  data: Partial<Pick<Todo, "title" | "description" | "completed">>
) {
  const todo = todos.find((item) => item.id === id && item.userId === userId);
  if (!todo) {
    return null;
  }

  if (typeof data.title === "string") {
    todo.title = data.title;
  }
  if (typeof data.description === "string") {
    todo.description = data.description;
  }
  if (typeof data.completed === "boolean") {
    todo.completed = data.completed;
  }

  return todo;
}

export function deleteTodo(userId: string, id: string) {
  const index = todos.findIndex((item) => item.id === id && item.userId === userId);
  if (index === -1) {
    return false;
  }
  todos.splice(index, 1);
  return true;
}
