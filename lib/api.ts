export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const ACCESS_TOKEN_KEY = "todo_access_token";

type ApiResponse<T = unknown> = {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  errors?: unknown[];
};

type AuthResponse = {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
};

type Profile = {
  id: string;
  name: string;
  email: string;
};

type Todo = {
  id: string;
  title: string;
  description: string;
  status: "pending" | "completed";
};

type TodoListPayload = {
  todos: Todo[];
  metadata: {
    totalCount: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  };
};

function isBrowser() {
  return typeof window !== "undefined";
}

function getStoredAccessToken() {
  if (!isBrowser()) {
    return null;
  }
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function setStoredAccessToken(token: string | null) {
  if (!isBrowser()) {
    return;
  }

  if (token) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

async function parseResponse<T>(response: Response) {
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = body?.message || response.statusText || "Request failed";
    throw new Error(message);
  }

  if (body && body.success === false) {
    throw new Error(body.message || "Request failed");
  }

  // Normalize responses: many APIs wrap payload in `{ success, data }` while
  // others return the payload at the top level. Prefer `data` when present,
  // otherwise return the whole body (which may already be the payload).
  if (body && typeof body === "object" && Object.prototype.hasOwnProperty.call(body, "data") && body.data != null) {
    return body.data as T;
  }

  return body as T;
}

async function refreshAccessToken() {
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    setStoredAccessToken(null);
    throw new Error(data?.message || "Unable to refresh access token.");
  }

  // Support both shapes: { success, data: { accessToken } } and { accessToken }
  const accessToken = data?.data?.accessToken ?? data?.accessToken;
  if (!accessToken) {
    throw new Error("Missing accessToken from refresh response.");
  }

  setStoredAccessToken(accessToken);
  return accessToken as string;
}

async function sendRequest<T>(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers ?? {});
  headers.set("Content-Type", "application/json");

  const accessToken = getStoredAccessToken();
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const requestInit: RequestInit = {
    credentials: "include",
    ...init,
    headers,
  };

  let response = await fetch(`${API_URL}${path}`, requestInit);

  if (response.status === 401 && accessToken) {
    try {
      const refreshedToken = await refreshAccessToken();
      headers.set("Authorization", `Bearer ${refreshedToken}`);
      response = await fetch(`${API_URL}${path}`, { ...requestInit, headers });
    } catch (error) {
      setStoredAccessToken(null);
      throw error;
    }
  }

  return parseResponse<T>(response);
}

// Auth helper: allow pages to store access tokens after performing auth requests
export function setAccessToken(token: string | null) {
  setStoredAccessToken(token);
}

export async function logoutUser() {
  await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });
  setStoredAccessToken(null);
}

export async function getProfile() {
  // Normalize profile responses: either { user } or user directly
  const res = await sendRequest<any>("/auth/me", { method: "GET" });
  if (res && res.user) {
    return { user: res.user };
  }
  return { user: res };
}

export async function getTodos(options: {
  page?: number;
  limit?: number;
  status?: "pending" | "completed" | "all";
  search?: string;
}) {
  const params = new URLSearchParams();
  params.set("page", String(options.page ?? 1));
  params.set("limit", String(options.limit ?? 10));

  if (options.search) {
    params.set("search", options.search);
  }

  if (options.status && options.status !== "all") {
    params.set("status", options.status);
  }

  return await sendRequest<TodoListPayload>(`/todos?${params.toString()}`, { method: "GET" });
}

export async function createTodo(title: string, description: string) {
  return await sendRequest<{ todo: Todo }>("/todos", {
    method: "POST",
    body: JSON.stringify({ title, description }),
  });
}

export async function updateTodo(id: string, data: { title?: string; description?: string; status?: "pending" | "completed" }) {
  return await sendRequest<{ todo: Todo }>(`/todos/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTodo(id: string) {
  return await sendRequest<{ success: boolean }>(`/todos/${id}`, {
    method: "DELETE",
  });
}

export function clearStoredAccessToken() {
  setStoredAccessToken(null);
}
