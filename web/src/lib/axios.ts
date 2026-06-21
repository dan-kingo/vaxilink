import axios, {
  type AxiosError,
  type AxiosRequestConfig,
} from "axios";
import { useAuthStore } from "@/store/authStore";
import { setAuthCookie, clearAuthCookie } from "@/lib/auth-cookie";
import type { ApiError, ApiSuccess, AuthData } from "@/types/api";

const baseURL = process.env.NEXT_PUBLIC_API_URL;

export const api = axios.create({
  baseURL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

// --- Token refresh queue (single-flight) ---

type QueueItem = {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let refreshQueue: QueueItem[] = [];

function processQueue(error: unknown, token: string | null) {
  refreshQueue.forEach((item) => {
    if (token) item.resolve(token);
    else item.reject(error);
  });
  refreshQueue = [];
}

// Attach the access token to every request.
api.interceptors.request.use((req) => {
  const token = useAuthStore.getState().session?.accessToken;
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// On 401, try to refresh once and replay the original request.
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (AxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(normalizeError(error));
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${token}`,
        };
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    const refreshToken = useAuthStore.getState().session?.refreshToken;

    if (!refreshToken) {
      useAuthStore.getState().clear();
      clearAuthCookie();
      isRefreshing = false;
      processQueue(error, null);
      return Promise.reject(normalizeError(error));
    }

    try {
      // Use a bare axios call so we don't recurse through these interceptors.
      const res = await axios.post<ApiSuccess<AuthData>>(
        `${baseURL}/auth/refresh`,
        { refreshToken },
      );

      const data = res.data.data;
      useAuthStore.getState().setAuth(data);
      // Keep the middleware presence cookie alive across token refreshes.
      if (data.profile?.role === "admin") {
        setAuthCookie(data.profile.role);
      }

      processQueue(null, data.session.accessToken);
      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${data.session.accessToken}`,
      };
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      useAuthStore.getState().clear();
      clearAuthCookie();
      return Promise.reject(normalizeError(refreshError));
    } finally {
      isRefreshing = false;
    }
  },
);

/**
 * Returns a user-facing message from any error thrown by the API layer.
 *
 * The response interceptor already rejects with a normalized {@link ApiError},
 * so React Query hands callers that object — not a raw AxiosError. Calling
 * {@link normalizeError} on an already-normalized error would hit the
 * "no response" branch and wrongly report a network error, so detect the
 * normalized shape first and fall back to normalizing raw errors.
 */
export function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "error" in error &&
    typeof (error as ApiError).error === "string"
  ) {
    return (error as ApiError).error;
  }
  return normalizeError(error).error;
}

export function normalizeError(error: unknown): ApiError {
  const axiosError = error as AxiosError<ApiError>;

  if (axiosError.response?.data?.error) {
    return {
      success: false,
      error: axiosError.response.data.error,
      details: axiosError.response.data.details,
    };
  }

  if (axiosError.code === "ECONNABORTED") {
    return { success: false, error: "Request timed out. Please try again." };
  }

  if (!axiosError.response) {
    return { success: false, error: "Network error. Please check your connection." };
  }

  return { success: false, error: "An unexpected error occurred." };
}

// Helper for multipart uploads (avatars, photos, content media, CSV).
export async function uploadFile<T>(
  url: string,
  file: File | Blob,
  fieldName = "file",
  onProgress?: (percent: number) => void,
): Promise<T> {
  const formData = new FormData();
  formData.append(fieldName, file);

  const res = await api.post<ApiSuccess<T>>(url, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });
  return res.data.data;
}
