import { useQuery } from "@tanstack/react-query"
import { getMyProfile } from "@/api/profiles"
import { useAuthStore } from "@/store/authStore"

export function useProfile() {
  const setProfile = useAuthStore((s) => s.setProfile)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const response = await getMyProfile()
      if (response.data.success) {
        setProfile(response.data.data)
        return response.data.data
      }
      throw new Error(response.data.error)
    },
    staleTime: 5 * 60 * 1000,
    enabled: isAuthenticated,
  })
}
