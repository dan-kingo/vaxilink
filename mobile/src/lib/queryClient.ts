import { QueryClient } from "@tanstack/react-query"

/**
 * Shared QueryClient instance. Exported from its own module (rather than created
 * inline in AppProviders) so non-React code — notably the offline sync engine —
 * can invalidate queries after a background flush.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
})
