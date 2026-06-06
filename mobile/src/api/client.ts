import axios, { type AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios"
import { config } from "@/config"
import { useAuthStore } from "@/store/authStore"
import type { ApiError, ApiSuccess, AuthData } from "@/types/api"

const client = axios.create({
  baseURL: config.apiUrl,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
})

type QueueItem = {
  resolve: (token: string) => void
  reject: (error: unknown) => void
}

let isRefreshing = false
let refreshQueue: QueueItem[] = []

function processQueue(error: unknown, token: string | null) {
  refreshQueue.forEach((item) => {
    if (token) item.resolve(token)
    else item.reject(error)
  })
  refreshQueue = []
}

client.interceptors.request.use(
  (req) => {
    const { session } = useAuthStore.getState()
    if (session?.accessToken) {
      req.headers.Authorization = `Bearer ${session.accessToken}`
    }
    return req
  },
  (error) => Promise.reject(error),
)

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          refreshQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers = { ...originalRequest.headers, Authorization: `Bearer ${token}` }
          return client(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      const { session } = useAuthStore.getState()

      if (!session?.refreshToken) {
        useAuthStore.getState().clear()
        isRefreshing = false
        processQueue(error, null)
        return Promise.reject(normalizeError(error))
      }

      try {
        const res = await axios.post<ApiSuccess<AuthData>>(`${config.apiUrl}/auth/refresh`, {
          refreshToken: session.refreshToken,
        })

        const newSession = res.data.data.session
        useAuthStore.getState().setSession(newSession)

        processQueue(null, newSession.accessToken)
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${newSession.accessToken}`,
        }
        return client(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        useAuthStore.getState().clear()
        return Promise.reject(normalizeError(refreshError))
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(normalizeError(error))
  },
)

function normalizeError(error: unknown): ApiError {
  const axiosError = error as AxiosError<ApiError>

  if (axiosError.response?.data?.error) {
    return { success: false, error: axiosError.response.data.error }
  }

  if (axiosError.code === "ECONNABORTED") {
    return { success: false, error: "Request timed out. Please check your connection." }
  }

  if (!axiosError.response) {
    return { success: false, error: "Network error. Please check your connection." }
  }

  return { success: false, error: "An unexpected error occurred." }
}

export async function uploadFile(
  url: string,
  fileUri: string,
  fieldName = "file",
  onProgress?: (progress: number) => void,
): Promise<AxiosResponse> {
  const formData = new FormData()
  const filename = fileUri.split("/").pop() ?? "file"

  formData.append(fieldName, {
    uri: fileUri,
    name: filename,
    type: "image/jpeg",
  } as unknown as Blob)

  return client.post(url, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total))
      }
    },
  })
}

export { client }
