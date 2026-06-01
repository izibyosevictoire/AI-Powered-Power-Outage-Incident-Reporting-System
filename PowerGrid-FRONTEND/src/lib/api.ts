const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

interface ApiErrorPayload {
  message?: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface StoredAuthUser {
  email?: string;
  role?: string;
  name?: string;
}

function getRequesterHeaders() {
  if (typeof window === "undefined") return {};
  const saved = window.localStorage.getItem("powergrid-auth-user");
  if (!saved) return {};
  try {
    const user = JSON.parse(saved) as StoredAuthUser;
    const headers: Record<string, string> = {};
    if (user.email) headers["X-User-Email"] = user.email;
    if (user.role) headers["X-User-Role"] = user.role;
    if (user.name) headers["X-User-Name"] = user.name;
    return headers;
  } catch {
    return {};
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      ...getRequesterHeaders(),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (response.status === 503 || response.status === 502) {
      message =
        "Backend is starting or auth-service is offline. Start service-registry, auth-service, then api-gateway (port 8080), wait ~30s, and try again.";
    } else if (response.status === 504) {
      message = "The server took too long to respond. Check that auth-service is running and try again.";
    }
    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload.message) message = payload.message;
    } catch {
      // Ignore JSON parse failures and keep fallback message.
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}
