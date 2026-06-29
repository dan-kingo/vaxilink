import React, { useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Linking,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ScreenWrapper } from "@/components/layout";
import { colors } from "@/constants/theme";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { useClinic } from "@/hooks/useClinic";
import { Shimmer } from "@/components/Shimmer";
import { ClinicIllustration } from "@/components/ClinicIllustration";

const WEEKDAY_ORDER = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

const DAY_LABELS: Record<string, string> = {
  sunday: "Sun",
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
};

function normalizeDay(day: string) {
  const lower = day.toLowerCase();
  if (lower.startsWith("sun")) return "sunday";
  if (lower.startsWith("mon")) return "monday";
  if (lower.startsWith("tue")) return "tuesday";
  if (lower.startsWith("wed")) return "wednesday";
  if (lower.startsWith("thu")) return "thursday";
  if (lower.startsWith("fri")) return "friday";
  if (lower.startsWith("sat")) return "saturday";
  return lower;
}

function formatServiceName(service: string) {
  const map: Record<string, string> = {
    vaccination: "Vaccinations",
    child_immunization: "Child Immunisation",
    maternal_care: "Maternal Care",
    health_education: "Health Education",
  };
  return (
    map[service] ??
    service.replace(/_/g, " ").replace(/\b\w/g, (chr) => chr.toUpperCase())
  );
}

function formatScheduleGroups(
  workingTime: { day: string; open: string; close: string }[],
) {
  const normalized = workingTime
    .map((entry) => {
      const dayKey = normalizeDay(entry.day);
      const index = WEEKDAY_ORDER.indexOf(
        dayKey as (typeof WEEKDAY_ORDER)[number],
      );
      return {
        index,
        dayKey,
        label: DAY_LABELS[dayKey] ?? entry.day,
        time: `${entry.open} - ${entry.close}`,
      };
    })
    .filter((item) => item.index >= 0)
    .sort((a, b) => a.index - b.index);

  const groups: Array<{
    from: string;
    to: string;
    time: string;
    lastIndex: number;
  }> = [];

  normalized.forEach((item) => {
    const previous = groups[groups.length - 1];
    if (
      previous &&
      previous.time === item.time &&
      item.index === previous.lastIndex + 1
    ) {
      previous.to = item.label;
      previous.lastIndex = item.index;
      return;
    }
    groups.push({
      from: item.label,
      to: item.label,
      time: item.time,
      lastIndex: item.index,
    });
  });

  return groups.map((group) => ({
    label: group.from === group.to ? group.from : `${group.from} - ${group.to}`,
    time: group.time,
  }));
}

function getTodayHours(
  workingTime?: { day: string; open: string; close: string }[],
) {
  if (!workingTime || workingTime.length === 0) return "Closed";
  const today = new Date();
  const currentDay = WEEKDAY_ORDER[today.getDay()];
  const entry = workingTime.find(
    (item) => normalizeDay(item.day) === currentDay,
  );
  return entry ? `${entry.open} - ${entry.close}` : "Closed";
}

function getAddress(clinic: any) {
  if (clinic.address_line) return clinic.address_line;
  return [clinic.woreda, clinic.zone, clinic.region].filter(Boolean).join(", ");
}

function formatDistance(distanceKm: number | null | undefined) {
  if (distanceKm == null) return null;
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

function buildDirectionsUrl(clinic: any) {
  const lat = clinic.latitude;
  const lon = clinic.longitude;
  if (lat == null || lon == null) return null;

  const label = encodeURIComponent(clinic.name ?? "Clinic");

  if (Platform.OS === "ios") {
    return `maps://?q=${label}&ll=${lat},${lon}`;
  }

  if (Platform.OS === "android") {
    return `geo:${lat},${lon}?q=${label}`;
  }

  return `https://www.openstreetmap.org/directions?from=&to=${lat}%2C${lon}`;
}

function ClinicDetailsShimmer() {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, alignSelf: "flex-start" }}>
        <Shimmer width={160} height={24} borderRadius={6} />
      </View>
      <View style={{ marginHorizontal: 20 }}>
        <Shimmer width="100%" height={200} borderRadius={24} />
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
        <Shimmer width={140} height={18} borderRadius={6} />
        <View
          style={{
            marginTop: 12,
            backgroundColor: colors.white,
            borderRadius: 24,
            padding: 18,
          }}
        >
          <Shimmer width="70%" height={20} borderRadius={6} />
          <View style={{ marginTop: 10 }}>
            <Shimmer width="100%" height={14} borderRadius={6} />
          </View>
          <View style={{ marginTop: 8 }}>
            <Shimmer width="60%" height={14} borderRadius={6} />
          </View>
          <View
            style={{
              marginTop: 16,
              borderTopWidth: 1,
              borderTopColor: colors.gray[100],
              paddingTop: 16,
            }}
          >
            <Shimmer width={90} height={13} borderRadius={6} />
            <View style={{ marginTop: 6 }}>
              <Shimmer width={120} height={15} borderRadius={6} />
            </View>
          </View>
        </View>
        <View style={{ marginTop: 20 }}>
          <Shimmer width={150} height={18} borderRadius={6} />
          <View
            style={{
              marginTop: 12,
              backgroundColor: colors.white,
              borderRadius: 24,
              padding: 18,
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <Shimmer width={100} height={32} borderRadius={999} />
            <Shimmer width={130} height={32} borderRadius={999} />
            <Shimmer width={90} height={32} borderRadius={999} />
          </View>
        </View>
        <View style={{ marginTop: 20 }}>
          <Shimmer width={140} height={18} borderRadius={6} />
          <View
            style={{
              marginTop: 12,
              backgroundColor: colors.white,
              borderRadius: 24,
              padding: 18,
            }}
          >
            <View style={{ flexDirection: "row", gap: 16 }}>
              <View style={{ flex: 1 }}>
                <Shimmer width={80} height={13} borderRadius={6} />
                <View style={{ marginTop: 6 }}>
                  <Shimmer width={120} height={15} borderRadius={6} />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Shimmer width={90} height={13} borderRadius={6} />
                <View style={{ marginTop: 6 }}>
                  <Shimmer width={140} height={15} borderRadius={6} />
                </View>
                <View style={{ marginTop: 4 }}>
                  <Shimmer width={100} height={15} borderRadius={6} />
                </View>
              </View>
            </View>
          </View>
        </View>
        <View style={{ marginTop: 28 }}>
          <Shimmer width="100%" height={56} borderRadius={16} />
        </View>
      </View>
    </View>
  );
}

export default function ClinicDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const clinicId =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
        ? params.id[0]
        : undefined;
  const userLat = typeof params.lat === "string" ? parseFloat(params.lat) : undefined;
  const userLon = typeof params.lon === "string" ? parseFloat(params.lon) : undefined;
  const { data: clinic, isLoading, isError, error } = useClinic(
    clinicId,
    userLat,
    userLon,
  );

  const address = useMemo(() => (clinic ? getAddress(clinic) : ""), [clinic]);
  const todayHours = useMemo(
    () => (clinic ? getTodayHours(clinic.working_time) : ""),
    [clinic],
  );
  const scheduleGroups = useMemo(
    () =>
      clinic && clinic.working_time
        ? formatScheduleGroups(clinic.working_time)
        : [],
    [clinic],
  );
  const distanceLabel = useMemo(
    () => formatDistance(clinic?.distance_km),
    [clinic],
  );

  const handleDirections = async () => {
    if (!clinic) return;
    const url = buildDirectionsUrl(clinic);
    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch {
      // Fallback to OpenStreetMap directions if the native map app fails
      const lat = clinic.latitude;
      const lon = clinic.longitude;
      if (lat != null && lon != null) {
        const fallback = `https://www.openstreetmap.org/directions?from=&to=${lat}%2C${lon}`;
        Linking.openURL(fallback);
      }
    }
  };

  const renderServiceTag = (service: string) => (
    <View
      key={service}
      style={{
        backgroundColor: colors.primaryLight,
        borderRadius: 999,
        paddingVertical: 8,
        paddingHorizontal: 14,
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <Text
        style={{ color: colors.primaryDark, fontSize: 12, fontWeight: "600" }}
      >
        {formatServiceName(service)}
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <ScreenWrapper>
        <ClinicDetailsShimmer />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} bounces={false}>
        <Pressable
          onPress={() => router.back()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 16,
            alignSelf: "flex-start",
          }}
        >
          <ArrowLeft size={22} color={colors.heading} />
          <Text
            style={{
              fontSize: 20,
              fontWeight: "700",
              color: colors.heading,
              letterSpacing: -0.3,
            }}
          >
            Clinic Details
          </Text>
        </Pressable>

        <View
          style={{
            marginHorizontal: 20,
            borderRadius: 24,
            overflow: "hidden",
            backgroundColor: colors.white,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.08,
            shadowRadius: 24,
            elevation: 5,
          }}
        >
          <ClinicIllustration width={391} height={200} />
        </View>

        {isError && (
          <View
            style={{
              marginHorizontal: 20,
              marginTop: 24,
              padding: 16,
              borderRadius: 20,
              backgroundColor: colors.white,
            }}
          >
            <Text
              style={{ color: colors.danger, fontSize: 15, fontWeight: "600" }}
            >
              {error instanceof Error
                ? error.message
                : "Unable to load clinic details."}
            </Text>
          </View>
        )}

        {clinic && (
          <View style={{ paddingHorizontal: 20 }}>
            <View style={{ marginTop: 24 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors.gray[500],
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 14,
                }}
              >
                Address & Hours
              </Text>

              <View
                style={{
                  backgroundColor: colors.white,
                  borderRadius: 24,
                  padding: 20,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.06,
                  shadowRadius: 24,
                  elevation: 4,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: "700",
                        color: colors.heading,
                        marginBottom: 6,
                      }}
                    >
                      {clinic.name}
                    </Text>
                    <Text
                      style={{
                        color: colors.gray[500],
                        fontSize: 13,
                        lineHeight: 20,
                      }}
                      numberOfLines={3}
                    >
                      {address}
                    </Text>
                    {distanceLabel && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 8,
                        }}
                      >
                        <MapPin size={13} color={colors.primary} />
                        <Text
                          style={{
                            color: colors.primary,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {distanceLabel}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View
                    style={{
                      alignItems: "flex-end",
                      justifyContent: "flex-start",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        backgroundColor: clinic.open_now
                          ? "#E8F8F0"
                          : "#FEF2F2",
                        borderRadius: 999,
                        paddingVertical: 6,
                        paddingHorizontal: 12,
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: clinic.open_now
                            ? colors.success
                            : colors.danger,
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "600",
                          color: clinic.open_now
                            ? colors.success
                            : colors.danger,
                        }}
                      >
                        {clinic.open_now ? "Open" : "Closed"}
                      </Text>
                    </View>
                  </View>
                </View>

                <View
                  style={{
                    marginTop: 18,
                    borderTopWidth: 1,
                    borderTopColor: colors.gray[100],
                    paddingTop: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.gray[500],
                    }}
                  >
                    Today{"\u2019"}s Hours
                  </Text>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      color: colors.heading,
                    }}
                  >
                    {todayHours}
                  </Text>
                </View>
              </View>
            </View>

            {clinic.available_services?.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: colors.gray[500],
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    marginBottom: 14,
                  }}
                >
                  Available Services
                </Text>
                <View
                  style={{
                    backgroundColor: colors.white,
                    borderRadius: 24,
                    padding: 20,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.06,
                    shadowRadius: 24,
                    elevation: 4,
                    flexDirection: "row",
                    flexWrap: "wrap",
                  }}
                >
                  {clinic.available_services.map(renderServiceTag)}
                </View>
              </View>
            )}

            {scheduleGroups.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: colors.gray[500],
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    marginBottom: 14,
                  }}
                >
                  Weekly Schedule
                </Text>
                <View
                  style={{
                    backgroundColor: colors.white,
                    borderRadius: 24,
                    padding: 20,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.06,
                    shadowRadius: 24,
                    elevation: 4,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      gap: 16,
                      flexWrap: "wrap",
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 80 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.gray[500],
                          marginBottom: 6,
                        }}
                      >
                        Today{"\u2019"}s Hours
                      </Text>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "600",
                          color: colors.heading,
                        }}
                      >
                        {todayHours}
                      </Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 140 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.gray[500],
                          marginBottom: 6,
                        }}
                      >
                        Weekly Hours
                      </Text>
                      {scheduleGroups.map((group) => (
                        <Text
                          key={`${group.label}-${group.time}`}
                          style={{
                            fontSize: 14,
                            color: colors.heading,
                            marginBottom: 4,
                          }}
                        >
                          {group.label}: {group.time}
                        </Text>
                      ))}
                    </View>
                  </View>
                </View>
              </View>
            )}

            <View style={{ marginTop: 32, paddingBottom: 20 }}>
              <Pressable
                onPress={handleDirections}
                style={({ pressed }) => ({
                  backgroundColor: colors.primary,
                  borderRadius: 16,
                  height: 56,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.25,
                  shadowRadius: 16,
                  elevation: 6,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text
                  style={{
                    color: colors.white,
                    fontSize: 16,
                    fontWeight: "700",
                  }}
                >
                  Get Directions
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}
