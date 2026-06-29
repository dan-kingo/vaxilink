import { useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { ScreenWrapper } from "@/components/layout";
import { CaregiverHeader } from "@/components/CaregiverHeader";
import { useAuthStore } from "@/store/authStore";
import { useChildStore } from "@/store/childStore";
import { useChildren, useChild } from "@/hooks/useChildren";
import { useBottomSpacing } from "@/hooks/useBottomSpacing";
import { useChildSchedule } from "@/hooks/useSchedule";
import { colors } from "@/constants/theme";
import { LinearGradient } from "expo-linear-gradient";

function getAgeText(dateOfBirth: string) {
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let months =
    (today.getFullYear() - dob.getFullYear()) * 12 +
    (today.getMonth() - dob.getMonth());
  if (today.getDate() < dob.getDate()) months -= 1;

  if (months < 1) return "Newborn";
  if (months < 12) return `${months} month${months > 1 ? "s" : ""}`;
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (remMonths === 0) return `${years} year${years > 1 ? "s" : ""}`;
  return `${years} yr ${remMonths} mo`;
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { tabBarSpacing } = useBottomSpacing();
  const { width } = useWindowDimensions();
  const profile = useAuthStore((s) => s.profile);
  const { selectedChildId, setSelectedChildId } = useChildStore();
  const { data: children, isLoading: childrenLoading } = useChildren();
  const { data: selectedChild, isLoading: selectedChildLoading } = useChild(
    selectedChildId ?? undefined,
  );
  const { data: schedule, isLoading: scheduleLoading } = useChildSchedule(
    selectedChildId ?? undefined,
  );

  const isChildDataLoading =
    !!selectedChildId && (selectedChildLoading || scheduleLoading);

  useEffect(() => {
    if (children && children.length > 0 && !selectedChildId) {
      setSelectedChildId(children[0].id);
    }
  }, [children, selectedChildId, setSelectedChildId]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t("caregiver.goodMorning");
    if (hour < 17) return t("caregiver.goodAfternoon");
    return t("caregiver.goodEvening");
  };

  const firstName = profile?.full_name?.split(" ")[0] || "Sarah";

  const dueDoses = schedule?.filter((d) => d.status === "due") ?? [];
  const givenDoses = schedule?.filter((d) => d.status === "given") ?? [];
  const upcomingDoses = schedule?.filter((d) => d.status === "upcoming") ?? [];
  const totalDoses = schedule?.length ?? 0;
  const vaccinationProgress =
    totalDoses > 0 ? Math.round((givenDoses.length / totalDoses) * 100) : 0;
  const nextVaccine = schedule
    ? [...dueDoses, ...upcomingDoses].sort(
        (a, b) =>
          new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
      )[0]
    : undefined;

  const selectedChildName = selectedChild
    ? [selectedChild.first_name, selectedChild.last_name]
        .filter(Boolean)
        .join(" ")
    : null;

  const hasNoChildren =
    !childrenLoading && (!children || children.length === 0);

  return (
    <ScreenWrapper withSafeArea={false} style={{ backgroundColor: "#F7FAFD" }}>
      <CaregiverHeader />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: tabBarSpacing, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
          <Text
            style={{
              fontSize: 26,
              fontWeight: "800",
              color: colors.heading,
              letterSpacing: -0.5,
            }}
          >
            {getGreeting()}, {firstName}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.gray[500],
              marginTop: 2,
              fontWeight: "500",
            }}
          >
            {t("caregiver.tagline")}
          </Text>
        </View>

        {childrenLoading && (
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        )}



        {hasNoChildren && (
          <View style={{ marginHorizontal: 20, marginBottom: 24 }}>
            <LinearGradient
              colors={["#2588EB", "#38BDF8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                borderRadius: 24,
                padding: 28,
                alignItems: "flex-start",
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 22,
                  fontWeight: "800",
                  color: "#ffffff",
                  marginBottom: 10,
                }}
              >
                Ready to get started?
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: "rgba(255,255,255,0.9)",
                  lineHeight: 20,
                  marginBottom: 22,
                }}
              >
                Add your first child to begin tracking vaccinations, reminders,
                and progress in one place.
              </Text>
              <Pressable
                onPress={() => router.push("/(main)/(caregiver)/add-child")}
                style={({ pressed }) => ({
                  backgroundColor: pressed
                    ? "rgba(255,255,255,0.9)"
                    : "#ffffff",
                  paddingHorizontal: 24,
                  paddingVertical: 14,
                  borderRadius: 14,
                })}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: colors.primary,
                  }}
                >
                  Add Your First Child
                </Text>
              </Pressable>
            </LinearGradient>
          </View>
        )}

        {selectedChildId && (
          <View style={{ marginBottom: 24 }}>
            <LinearGradient
              colors={["#2588EB", "#38BDF8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                marginHorizontal: 20,
                marginBottom: 24,
                borderRadius: 24,
                padding: 20,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              <Text
                style={{
                  color: "#ffffff",
                  fontSize: 18,
                  fontWeight: "700",
                  marginBottom: 12,
                }}
              >
                Upcoming Vaccine
              </Text>

              {isChildDataLoading ? (
                <View>
                  <View
                    style={{
                      height: 18,
                      width: "65%",
                      backgroundColor: "rgba(255,255,255,0.22)",
                      borderRadius: 10,
                      marginBottom: 10,
                    }}
                  />
                  <View
                    style={{
                      height: 14,
                      width: "30%",
                      backgroundColor: "rgba(255,255,255,0.22)",
                      borderRadius: 8,
                      marginBottom: 8,
                    }}
                  />
                  <View
                    style={{
                      height: 12,
                      width: "40%",
                      backgroundColor: "rgba(255,255,255,0.18)",
                      borderRadius: 8,
                      marginTop: 6,
                    }}
                  />
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                    style={{ marginTop: 16 }}
                  />
                </View>
              ) : nextVaccine ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <View style={{ gap: 3 }}>
                      <Text style={{ color: "#ffffff", fontSize: 15 }}>
                        <Text style={{ fontWeight: "700" }}>Child: </Text>
                        <Text style={{ fontWeight: "400" }}>{selectedChildName}</Text>
                      </Text>
                      <Text style={{ color: "#ffffff", fontSize: 14 }}>
                        <Text style={{ fontWeight: "700" }}>Vaccine: </Text>
                        <Text style={{ fontWeight: "400" }}>{nextVaccine.vaccine_name}</Text>
                      </Text>
                      <Text style={{ color: "#ffffff", fontSize: 14 }}>
                        <Text style={{ fontWeight: "700" }}>Due: </Text>
                        <Text style={{ fontWeight: "400" }}>
                          {new Date(nextVaccine.due_date).toLocaleDateString()}
                        </Text>
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => router.push(`/(main)/(caregiver)/child-detail?id=${selectedChildId}`)}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? "#E8F0FE" : "#ffffff",
                        alignSelf: "flex-start",
                        paddingHorizontal: 18,
                        paddingVertical: 8,
                        borderRadius: 12,
                        marginTop: 16,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 2,
                      })}
                    >
                      <Text
                        style={{
                          color: colors.primary,
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        View Details
                      </Text>
                    </Pressable>
                  </View>

                  <Image
                    source={require("@assets/svgs/injection child.png")}
                    style={{
                      width: 116,
                      height: 116,
                    }}
                    resizeMode="contain"
                  />
                </View>
              ) : (
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  All up to date
                </Text>
              )}
            </LinearGradient>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}
              snapToInterval={width * 0.8 + 14}
              decelerationRate="fast"
            >
              {[
                {
                  label:
                    dueDoses.length > 0 ? "MISSED / DUE" : "MISSED / DUE",
                  value: dueDoses.length,
                  description:
                    dueDoses.length > 0
                      ? `${dueDoses.length} missed vaccine${dueDoses.length !== 1 ? "s" : ""}`
                      : "No missed vaccines",
                  backgroundColor: dueDoses.length > 0 ? "#FEF2F2" : "#F8FAFC",
                  borderColor: dueDoses.length > 0 ? "#FECACA" : "#E2E8F0",
                  textColor: dueDoses.length > 0 ? "#DC2626" : "#6B7280",
                },
                {
                  label: "COMPLETED",
                  value: givenDoses.length,
                  description: `${givenDoses.length} completed vaccine${givenDoses.length !== 1 ? "s" : ""}`,
                  backgroundColor:
                    givenDoses.length > 0 ? "#F0FDF4" : "#F8FAFC",
                  borderColor: givenDoses.length > 0 ? "#BBF7D0" : "#E2E8F0",
                  textColor: "#16A34A",
                },
                {
                  label: "SCHEDULED",
                  value: upcomingDoses.length,
                  description: `upcoming vaccine${upcomingDoses.length !== 1 ? "s" : ""}`,
                  backgroundColor:
                    upcomingDoses.length > 0 ? "#EFF6FF" : "#F8FAFC",
                  borderColor: upcomingDoses.length > 0 ? "#BFDBFE" : "#E2E8F0",
                  textColor: "#2563EB",
                },
              ].map((card) => (
                <View
                  key={card.label}
                  style={{
                    width: width * 0.8,
                    borderRadius: 22,
                    padding: 16,
                    backgroundColor: card.backgroundColor,
                    borderWidth: 1,
                    borderColor: card.borderColor,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: card.textColor,
                      marginBottom: 8,
                    }}
                  >
                    {card.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: "800",
                      color: card.textColor,
                    }}
                  >
                    {card.value}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: card.textColor,
                      marginTop: 4,
                    }}
                  >
                    {card.description}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {selectedChild && (
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                color: colors.heading,
                paddingHorizontal: 20,
                marginBottom: 12,
              }}
            >
              {t("caregiver.vaccinationProgress")}
            </Text>
            <View
              style={{
                marginHorizontal: 20,
                backgroundColor: "#ffffff",
                borderRadius: 20,
                borderWidth: 1,
                borderColor: "#E2E8F0",
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                shadowColor: "#0F172A",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.04,
                shadowRadius: 10,
                elevation: 2,
              }}
            >
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  borderWidth: 6.5,
                  borderColor: "#EBF3FF",
                  borderTopColor: colors.primary,
                  borderRightColor: colors.primary,
                  borderLeftColor: colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "800",
                    color: colors.heading,
                  }}
                >
                  {vaccinationProgress}%
                </Text>
              </View>

              <View style={{ flex: 1, marginLeft: 20 }}>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: colors.heading,
                  }}
                >
                  {t("caregiver.percentCompleted", {
                    percent: vaccinationProgress,
                  })}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.gray[500],
                    marginTop: 2,
                    fontWeight: "500",
                  }}
                >
                  {t("caregiver.vaccinesCompleted", {
                    count: givenDoses.length,
                    total: totalDoses,
                  })}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: colors.heading,
              paddingHorizontal: 20,
              marginBottom: 12,
            }}
          >
            {t("caregiver.quickActions")}
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              width: "100%",
            }}
          >
            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/add-child")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#EBF3FF",
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#DBEAFE",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/add children icon.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.addChild")}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(main)/shared/digital-cards")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#E8F6EE",
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#D1FAE5",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/digital card.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.digitalCard")}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(main)/shared/find-clinics")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#EBF3FF",
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#DBEAFE",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/find clinic.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.findClinic")}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(main)/(caregiver)/education")}
              style={({ pressed }) => ({
                flex: 1,
                marginHorizontal: 4,
                backgroundColor: "#E8F6EE",
                borderRadius: 18,
                paddingVertical: 14,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 116,
                borderWidth: 1,
                borderColor: "#D1FAE5",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Image
                source={require("@assets/svgs/education card.png")}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.gray[800],
                  textAlign: "center",
                  marginTop: 8,
                }}
                numberOfLines={2}
              >
                {t("caregiver.healthEducation")}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}
