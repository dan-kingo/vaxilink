import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CreditCard,
  Baby,
  Syringe,
  CalendarClock,
  PieChart,
  ChevronRight,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { Shimmer } from "@/components/Shimmer";
import { useEventStream } from "@/hooks/useEventStream";
import { getMyChildren } from "@/api/children";
import { getImmunizationCard } from "@/api/immunizationCards";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/constants/theme";
import type { ImmunizationCardData } from "@/api/immunizationCards";

function ChildCardShimmer() {
  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        overflow: "hidden",
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", padding: 16 }}>
        <Shimmer
          width={40}
          height={40}
          borderRadius={20}
          style={{ marginRight: 12 }}
        />
        <View style={{ flex: 1, gap: 6 }}>
          <Shimmer width="50%" height={15} borderRadius={999} />
          <Shimmer width="30%" height={12} borderRadius={999} />
        </View>
      </View>
    </View>
  );
}

function ExpandedCardShimmer() {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: colors.gray[50],
              borderRadius: 10,
              paddingVertical: 10,
              paddingHorizontal: 12,
            }}
          >
            <Shimmer width={16} height={16} borderRadius={8} />
            <View style={{ gap: 4 }}>
              <Shimmer width={48} height={10} borderRadius={999} />
              <Shimmer width={32} height={14} borderRadius={999} />
            </View>
          </View>
        ))}
      </View>
      <View style={{ gap: 6 }}>
        <Shimmer width="40%" height={13} borderRadius={999} />
        <Shimmer width="100%" height={13} borderRadius={999} />
        <Shimmer width="100%" height={13} borderRadius={999} />
        <Shimmer width="60%" height={13} borderRadius={999} />
      </View>
    </View>
  );
}

function ChildCard({
  child,
}: {
  child: {
    id: string;
    first_name: string;
    last_name: string | null;
    date_of_birth: string;
  };
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const cardQuery = useQuery({
    queryKey: ["immunization-card", child.id],
    queryFn: async () => {
      const res = await getImmunizationCard(child.id);
      if (res.data.success) return res.data.data;
      throw new Error(res.data.error);
    },
    enabled: expanded,
  });

  const childName = [child.first_name, child.last_name]
    .filter(Boolean)
    .join(" ");
  const ageMonths = Math.floor(
    (new Date().getTime() - new Date(child.date_of_birth).getTime()) /
      (1000 * 60 * 60 * 24 * 30.44),
  );

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.gray[200],
        overflow: "hidden",
        marginBottom: 12,
      }}
    >
      <Pressable
        onPress={() => setExpanded(!expanded)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          padding: 16,
          backgroundColor: pressed ? colors.gray[50] : "transparent",
        })}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.primaryLight,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Baby size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }}
          >
            {childName}
          </Text>
          <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 1 }}>
            {ageMonths} months
          </Text>
        </View>
        <ChevronRight
          size={18}
          color={colors.gray[400]}
          style={{ transform: [{ rotate: expanded ? "90deg" : "0deg" }] }}
        />
      </Pressable>

      {expanded && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.gray[100],
            padding: 16,
          }}
        >
          {cardQuery.isLoading ? (
            <ExpandedCardShimmer />
          ) : cardQuery.error ? (
            <Text style={{ fontSize: 13, color: colors.danger }}>
              {t("common.somethingWentWrong")}
            </Text>
          ) : cardQuery.data ? (
            <CardDetails data={cardQuery.data} childId={child.id} />
          ) : null}
        </View>
      )}
    </View>
  );
}

function CardDetails({
  data,
  childId,
}: {
  data: ImmunizationCardData;
  childId: string;
}) {
  const { t } = useTranslation();

  const stats = [
    {
      label: t("digitalCards.totalGiven"),
      value: data.summary.total_given,
      icon: <Syringe size={16} color={colors.primary} />,
    },
    {
      label: t("digitalCards.totalDue"),
      value: data.summary.total_due,
      icon: <CalendarClock size={16} color="#d97706" />,
    },
    {
      label: t("digitalCards.totalUpcoming"),
      value: data.summary.total_upcoming,
      icon: <CalendarClock size={16} color={colors.primary} />,
    },
    {
      label: t("digitalCards.completionRate"),
      value: `${data.summary.completion_percentage}%`,
      icon: <PieChart size={16} color={colors.success} />,
    },
  ];

  return (
    <View>
      {/* Stats row */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 16,
        }}
      >
        {stats.map((s) => (
          <View
            key={s.label}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: colors.gray[50],
              borderRadius: 10,
              paddingVertical: 8,
              paddingHorizontal: 12,
            }}
          >
            {s.icon}
            <View>
              <Text style={{ fontSize: 10, color: colors.gray[500] }}>
                {s.label}
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: colors.gray[800],
                }}
              >
                {s.value}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Vaccination records preview */}
      {data.records.length > 0 && (
        <View style={{ marginBottom: 16 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: colors.gray[600],
              marginBottom: 8,
            }}
          >
            Recent Vaccinations
          </Text>
          {data.records.slice(0, 3).map((r, i) => (
            <View
              key={i}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 6,
                borderBottomWidth:
                  i < Math.min(data.records.length, 3) - 1 ? 1 : 0,
                borderBottomColor: colors.gray[100],
              }}
            >
              <Text style={{ fontSize: 13, color: colors.gray[700] }}>
                {r.vaccine_name} (Dose {r.dose_number})
              </Text>
              <Text style={{ fontSize: 12, color: colors.gray[500] }}>
                {new Date(r.administered_on).toLocaleDateString()}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* View full card button */}
      <Pressable
        onPress={() => router.push(`/immunization-card/${childId}`)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: colors.primary,
          paddingVertical: 10,
          backgroundColor: pressed ? colors.primaryLight : "transparent",
        })}
      >
        <CreditCard size={16} color={colors.primary} />
        <Text
          style={{ fontSize: 14, fontWeight: "600", color: colors.primary }}
        >
          {t("digitalCards.viewCard")}
        </Text>
      </Pressable>
    </View>
  );
}

export default function DigitalCardsScreen() {
  const { t } = useTranslation();
  const profile = useAuthStore((s) => s.profile);

  const queryClient = useQueryClient();

  useEventStream("child.created", () => {
    queryClient.invalidateQueries({ queryKey: ["my-children"] });
  });

  useEventStream("child.updated", ({ childId }) => {
    queryClient.invalidateQueries({ queryKey: ["my-children"] });
    queryClient.invalidateQueries({ queryKey: ["immunization-card", childId] });
  });

  useEventStream("vaccine-record.created", ({ childId }) => {
    queryClient.invalidateQueries({ queryKey: ["immunization-card", childId] });
  });

  useEventStream("vaccine-record.updated", ({ childId }) => {
    queryClient.invalidateQueries({ queryKey: ["immunization-card", childId] });
  });

  const childrenQuery = useQuery({
    queryKey: ["my-children"],
    queryFn: async () => {
      const res = await getMyChildren();
      return res.data.data;
    },
    enabled: !!profile?.id,
  });

  return (
    <ScreenWrapper>
      {/* Header */}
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

      {childrenQuery.isLoading ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: 40,
          }}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <ChildCardShimmer key={i} />
          ))}
        </ScrollView>
      ) : childrenQuery.error ||
        !childrenQuery.data ||
        childrenQuery.data.length === 0 ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 20,
          }}
        >
          <CreditCard size={48} color={colors.gray[300]} />
          <Text
            style={{
              fontSize: 15,
              color: colors.gray[500],
              marginTop: 12,
              textAlign: "center",
            }}
          >
            {t("digitalCards.noChildren")}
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
          {childrenQuery.data.map(
            (child: {
              id: string;
              first_name: string;
              last_name: string | null;
              date_of_birth: string;
            }) => (
              <ChildCard key={child.id} child={child} />
            ),
          )}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}
