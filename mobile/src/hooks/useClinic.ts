import { useQuery } from "@tanstack/react-query";
import { getClinic } from "@/api/clinics";

export function useClinic(clinicId?: string) {
  return useQuery({
    queryKey: ["clinic", clinicId],
    queryFn: async () => {
      if (!clinicId) throw new Error("Clinic id is required");
      const response = await getClinic(clinicId);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    },
    enabled: !!clinicId,
    staleTime: 1000 * 60 * 2,
  });
}
