import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  User,
  Syringe,
  CalendarClock,
  MapPin,
  CheckCircle2,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { useToast } from "@/components/ToastProvider";
import { useEventStream } from "@/hooks/useEventStream";
import {
  getImmunizationCard,
  downloadImmunizationCard,
} from "@/api/immunizationCards";
import { colors } from "@/constants/theme";

export default function ImmunizationCardDetailScreen() {
  const { t } = useTranslation();
  const { childId } = useLocalSearchParams<{ childId: string }>();

  const [isDownloading, setIsDownloading] = useState(false);
  const { showToast } = useToast();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["immunization-card", childId],
    queryFn: async () => {
      const res = await getImmunizationCard(childId!);
      if (res.data.success) return res.data.data;
      throw new Error(res.data.error);
    },
    enabled: !!childId,
  });

  useEventStream("child.updated", ({ childId: updatedChildId }) => {
    if (updatedChildId === childId) refetch();
  });

  useEventStream("vaccine-record.created", ({ childId: updatedChildId }) => {
    if (updatedChildId === childId) refetch();
  });

  useEventStream("vaccine-record.updated", ({ childId: updatedChildId }) => {
    if (updatedChildId === childId) refetch();
  });

  const handleDownload = async () => {
    if (!childId) return;

    try {
      setIsDownloading(true);
      const result = await downloadImmunizationCard(childId);
      showToast({
        title: t("digitalCards.downloadPdf"),
        message: `Saved to ${result.uri}`,
        type: "success",
      });
    } catch (err) {
      showToast({
        title: t("common.somethingWentWrong"),
        message: err instanceof Error ? err.message : String(err),
        type: "error",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <ScreenWrapper>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.gray[100],
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? colors.gray[100] : "transparent",
          })}
        >
          <ArrowLeft size={22} color={colors.gray[700]} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            color: colors.heading,
            marginLeft: 8,
          }}
        >
          {t("digitalCards.title")}
        </Text>
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error || !data ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontSize: 15, color: colors.danger }}>
            {t("common.somethingWentWrong")}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: 40,
          }}
        >
          {/* Child Info */}
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.gray[200],
              padding: 16,
              marginBottom: 16,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.primaryLight,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                }}
              >
                <User size={24} color={colors.primary} />
              </View>
              <View>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "700",
                    color: colors.heading,
                  }}
                >
                  {data.child.first_name} {data.child.last_name ?? ""}
                </Text>
                <Text style={{ fontSize: 13, color: colors.gray[500] }}>
                  {data.child.sex} &middot; {data.child.age_months} months
                </Text>
              </View>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <MapPin size={14} color={colors.gray[400]} />
              <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                {data.area.region} &gt; {data.area.zone} &gt; {data.area.woreda}{" "}
                &gt; {data.area.kebele}
              </Text>
            </View>
          </View>

          {/* Summary Cards */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 16,
            }}
          >
            <SummaryCard
              icon={<Syringe size={20} color={colors.primary} />}
              label={t("digitalCards.totalGiven")}
              value={String(data.summary.total_given)}
            />
            <SummaryCard
              icon={<CalendarClock size={20} color="#d97706" />}
              label={t("digitalCards.totalDue")}
              value={String(data.summary.total_due)}
            />
            <SummaryCard
              icon={<CalendarClock size={20} color={colors.primary} />}
              label={t("digitalCards.totalUpcoming")}
              value={String(data.summary.total_upcoming)}
            />
            <SummaryCard
              icon={<CheckCircle2 size={20} color={colors.success} />}
              label={t("digitalCards.completionRate")}
              value={`${data.summary.completion_percentage}%`}
            />
          </View>

          <Pressable
            onPress={handleDownload}
            disabled={isDownloading || isLoading}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 14,
              borderRadius: 14,
              backgroundColor:
                isDownloading || isLoading ? colors.gray[100] : colors.primary,
              marginBottom: 16,
            })}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text
                style={{ color: "#ffffff", fontSize: 15, fontWeight: "700" }}
              >
                {t("digitalCards.downloadPdf")}
              </Text>
            )}
          </Pressable>

          {/* Vaccination History */}
          {data.records.length > 0 && (
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors.heading,
                  marginBottom: 10,
                }}
              >
                Vaccination History
              </Text>
              {data.records.map((r, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.gray[200],
                    padding: 12,
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.gray[800],
                      }}
                    >
                      {r.vaccine_name}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.gray[500] }}>
                      Dose {r.dose_number}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.gray[500],
                      marginTop: 4,
                    }}
                  >
                    {new Date(r.administered_on).toLocaleDateString()}
                    {r.facility_name ? ` at ${r.facility_name}` : ""}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Upcoming */}
          {data.upcoming.length > 0 && (
            <View>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors.heading,
                  marginBottom: 10,
                }}
              >
                Upcoming Doses
              </Text>
              {data.upcoming.map((u, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.gray[200],
                    padding: 12,
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.gray[800],
                      }}
                    >
                      {u.vaccine_name}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.gray[500] }}>
                      Dose {u.dose_number}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginTop: 4,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                      Due: {new Date(u.due_date).toLocaleDateString()}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: u.status === "due" ? "#d97706" : colors.primary,
                      }}
                    >
                      {u.status === "due" ? "Due" : "Upcoming"}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: "45%",
        backgroundColor: "#ffffff",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[200],
        padding: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      {icon}
      <View>
        <Text style={{ fontSize: 11, color: colors.gray[500] }}>{label}</Text>
        <Text
          style={{ fontSize: 18, fontWeight: "700", color: colors.heading }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
