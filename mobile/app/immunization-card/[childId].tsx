import { useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Image,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import {
  ArrowLeft,
  Download,
  Calendar,
  CalendarClock,
  Syringe,
  Droplet,
  MapPin,
  CheckCircle2,
  BadgeCheck,
  ShieldCheck,
  Building2,
  User,
  ChevronRight,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { useBottomSpacing } from "@/hooks/useBottomSpacing";
import { useToast } from "@/components/ToastProvider";
import { useEventStream } from "@/hooks/useEventStream";
import { getImmunizationCard } from "@/api/immunizationCards";
import { colors } from "@/constants/theme";

const ICON_PALETTE = [
  { bg: "#DCFCE7", color: "#16A34A" },
  { bg: "#DBEAFE", color: "#2563EB" },
  { bg: "#FEF3C7", color: "#D97706" },
  { bg: "#EDE9FE", color: "#7C3AED" },
  { bg: "#FCE7F3", color: "#DB2777" },
  { bg: "#CFFAFE", color: "#0891B2" },
];

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function CompletionRing({ percentage }: { percentage: number }) {
  const size = 96;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#ffffff"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ color: "#ffffff", fontSize: 20, fontWeight: "800" }}>{clamped}%</Text>
    </View>
  );
}

export default function ImmunizationCardDetailScreen() {
  const { t } = useTranslation();
  const { screenSpacing } = useBottomSpacing();
  const { childId } = useLocalSearchParams<{ childId: string }>();

  const [isDownloading, setIsDownloading] = useState(false);
  const cardRef = useRef<View>(null);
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
    if (isDownloading || !data || !cardRef.current) return;

    try {
      setIsDownloading(true);
      // Snapshot the rendered card exactly as shown on screen.
      const uri = await captureRef(cardRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          UTI: "public.png",
          dialogTitle: t("digitalCards.cardTitle"),
        });
        showToast({ title: t("digitalCards.downloadShared"), type: "success" });
      } else {
        showToast({ title: t("digitalCards.downloadSaved"), type: "success" });
      }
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

  const nextDue = data?.upcoming?.length
    ? data.upcoming.reduce((min, u) =>
        new Date(u.due_date) < new Date(min.due_date) ? u : min,
      )
    : null;

  return (
    <ScreenWrapper withSafeArea={false}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-14 pb-3">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white"
          hitSlop={6}
        >
          <ArrowLeft size={22} color={colors.heading} />
        </Pressable>
        <View className="flex-1 ml-3">
          <Text className="text-xl font-bold text-heading">
            {t("digitalCards.cardTitle")}
          </Text>
          <Text className="text-sm text-gray-500">
            {t("digitalCards.cardSubtitle")}
          </Text>
        </View>
        <Pressable
          onPress={handleDownload}
          disabled={isDownloading || isLoading || !data}
          className="h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white"
          hitSlop={6}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Download size={22} color={colors.primary} />
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error || !data ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-center text-base text-red-500">
            {t("common.somethingWentWrong")}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: screenSpacing }}
          showsVerticalScrollIndicator={false}
        >
          <View
            ref={cardRef}
            collapsable={false}
            style={{
              backgroundColor: "#F8FAFC",
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 24,
            }}
          >
          {/* Hero card */}
          <LinearGradient
            colors={["#2588EB", "#38BDF8"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 24, padding: 18, marginTop: 8 }}
          >
            <View className="flex-row items-center">
              {/* Photo */}
              <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white/20">
                {data.child.photo_url ? (
                  <Image
                    source={{ uri: data.child.photo_url }}
                    style={{ height: "100%", width: "100%" }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-3xl font-bold text-white">
                    {data.child.first_name?.[0]?.toUpperCase() ?? "?"}
                  </Text>
                )}
              </View>

              <View className="flex-1 ml-3">
                <Text className="text-xl font-bold text-white" numberOfLines={1}>
                  {data.child.first_name} {data.child.last_name ?? ""}
                </Text>
                <View className="mt-2 flex-row items-center gap-1.5">
                  <Calendar size={14} color="rgba(255,255,255,0.85)" />
                  <View>
                    <Text className="text-[11px] text-white/70">
                      {t("digitalCards.dateOfBirth")}
                    </Text>
                    <Text className="text-sm font-semibold text-white">
                      {formatDate(data.child.date_of_birth)}
                    </Text>
                  </View>
                </View>
                <View className="mt-1.5 flex-row items-center gap-1.5">
                  <User size={14} color="rgba(255,255,255,0.85)" />
                  <View>
                    <Text className="text-[11px] text-white/70">
                      {t("digitalCards.age")}
                    </Text>
                    <Text className="text-sm font-semibold text-white">
                      {t("digitalCards.ageMonths", { count: data.child.age_months })}
                    </Text>
                  </View>
                </View>
              </View>

              <CompletionRing percentage={data.summary.completion_percentage} />
            </View>

            {/* Verified pill */}
            <View className="mt-3 flex-row">
              <View className="flex-row items-center gap-1.5 rounded-full bg-white px-3 py-1.5">
                <BadgeCheck size={16} color={colors.primary} />
                <Text className="text-sm font-semibold text-primary">
                  {t("digitalCards.verifiedRecord")}
                </Text>
              </View>
            </View>

            {/* Stats strip */}
            <View className="mt-4 flex-row rounded-2xl bg-white/15 p-3">
              <HeroStat
                icon={<CheckCircle2 size={16} color="#ffffff" />}
                label={t("digitalCards.vaccinesCompleted")}
                value={`${data.summary.total_given} of ${data.summary.total_given + data.summary.total_due}`}
              />
              <View className="w-px bg-white/25" />
              <HeroStat
                icon={<Calendar size={16} color="#ffffff" />}
                label={t("digitalCards.nextVaccineDue")}
                value={nextDue ? formatDate(nextDue.due_date) : t("digitalCards.none")}
              />
              <View className="w-px bg-white/25" />
              <HeroStat
                icon={<ShieldCheck size={16} color="#ffffff" />}
                label={t("digitalCards.healthRecordStatus")}
                value={t("digitalCards.upToDate")}
              />
            </View>
          </LinearGradient>

          {/* Vaccination history */}
          {data.records.length > 0 && (
            <View className="mt-6">
              <Text className="text-lg font-bold text-heading">
                {t("digitalCards.vaccinationHistory")}
              </Text>
              <Text className="mb-3 text-sm text-gray-500">
                {t("digitalCards.vaccinationHistorySubtitle")}
              </Text>

              {data.records.map((r, i) => {
                const palette = ICON_PALETTE[i % ICON_PALETTE.length];
                const isLast = i === data.records.length - 1;
                const VaccineIcon = i % 2 === 0 ? Syringe : Droplet;
                return (
                  <View key={i} className="flex-row">
                    {/* Timeline */}
                    <View className="items-center" style={{ width: 28 }}>
                      <View className="h-6 w-6 items-center justify-center rounded-full bg-success">
                        <CheckCircle2 size={14} color="#ffffff" />
                      </View>
                      {!isLast && <View className="flex-1 w-0.5 bg-success/40" />}
                    </View>

                    {/* Card */}
                    <View className="mb-3 ml-2 flex-1 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
                      <View className="flex-row items-center">
                        <View
                          className="h-10 w-10 items-center justify-center rounded-full"
                          style={{ backgroundColor: palette.bg }}
                        >
                          <VaccineIcon size={18} color={palette.color} />
                        </View>
                        <View className="flex-1 ml-3">
                          <Text className="text-base font-bold text-heading">
                            {r.vaccine_name} {r.dose_number}
                          </Text>
                          <View className="mt-0.5 flex-row items-center gap-1">
                            <Calendar size={12} color={colors.gray[400]} />
                            <Text className="text-xs text-gray-500">
                              {t("digitalCards.administered")}: {formatDate(r.administered_on)}
                            </Text>
                          </View>
                          {r.facility_name && (
                            <View className="mt-0.5 flex-row items-center gap-1">
                              <MapPin size={12} color={colors.gray[400]} />
                              <Text className="text-xs text-gray-500" numberOfLines={1}>
                                {r.facility_name}
                                {data.area.kebele ? `, ${data.area.kebele}` : ""}
                              </Text>
                            </View>
                          )}
                        </View>
                        <View className="flex-row items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2 py-1">
                          <CheckCircle2 size={12} color={colors.success} />
                          <Text className="text-[11px] font-semibold text-success">
                            {t("digitalCards.completed")}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Upcoming vaccine */}
          {nextDue && (
            <View className="mt-2 rounded-2xl bg-primary-light p-4">
              <View className="flex-row items-center gap-1.5">
                <CalendarClock size={14} color={colors.primary} />
                <Text className="text-xs font-semibold text-primary">
                  {t("digitalCards.upcomingVaccine")}
                </Text>
              </View>
              <View className="mt-1.5 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-lg font-bold text-primary">
                    {nextDue.vaccine_name} {nextDue.dose_number}
                  </Text>
                  <Text className="mt-0.5 text-sm text-gray-700">
                    {t("digitalCards.dueLabel")}: {formatDate(nextDue.due_date)}
                  </Text>
                 
                </View>
                <Pressable
                  onPress={() => router.push("/(main)/(caregiver)/(tabs)/schedule")}
                  className="flex-row items-center gap-1 rounded-full bg-primary px-4 py-3"
                >
                  <Text className="text-sm font-semibold text-white">
                    {t("digitalCards.viewSchedule")}
                  </Text>
                  <ChevronRight size={16} color="#ffffff" />
                </Pressable>
              </View>
            </View>
          )}

          {/* Official record details */}
          <View className="mt-6">
            <Text className="mb-3 text-lg font-bold text-heading">
              {t("digitalCards.officialRecordDetails")}
            </Text>
            <View className="rounded-2xl border border-gray-100 bg-white p-1 shadow-sm">
              <DetailRow
                icon={<MapPin size={18} color={colors.primary} />}
                label={t("digitalCards.areaKebele")}
                value={data.area.kebele}
              />
              {data.records[0]?.facility_name && (
                <DetailRow
                  icon={<Building2 size={18} color={colors.primary} />}
                  label={t("digitalCards.healthFacility")}
                  value={data.records[0].facility_name}
                />
              )}
              {data.caregiver?.full_name && (
                <DetailRow
                  icon={<User size={18} color={colors.primary} />}
                  label={t("digitalCards.caregiverLabel")}
                  value={data.caregiver.full_name}
                  isLast
                />
              )}
            </View>
          </View>

          {/* Verified footer */}
          <View className="mt-6 flex-row items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-success">
              <ShieldCheck size={20} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-success">
                {t("digitalCards.verifiedBannerTitle")}
              </Text>
              <Text className="mt-0.5 text-xs text-gray-600">
                {t("digitalCards.verifiedBannerBody")}
              </Text>
            </View>
          </View>
          </View>
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

function HeroStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-1 items-center px-1.5">
      {icon}
      <Text className="mt-1 text-center text-[10px] text-white/75" numberOfLines={1}>
        {label}
      </Text>
      <Text className="mt-0.5 text-center text-xs font-bold text-white" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
  isLast,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View
      className={`flex-row items-center gap-3 px-3 py-3.5 ${isLast ? "" : "border-b border-gray-100"}`}
    >
      {icon}
      <View className="flex-1">
        <Text className="text-xs text-gray-500">{label}</Text>
        <Text className="text-sm font-semibold text-heading" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}
