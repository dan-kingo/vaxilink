import { useQuery } from "@tanstack/react-query";
import { getClinic } from "@/api/clinics";

export function useClinic(clinicId?: string, lat?: number, lon?: number) {
  return useQuery({
    queryKey: ["clinic", clinicId, lat, lon],
    queryFn: async () => {
      if (!clinicId) throw new Error("Clinic id is required");
      const response = await getClinic(clinicId, { lat, lon });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    },
    enabled: !!clinicId,
    staleTime: 1000 * 60 * 2,
  });
}
