import { View, Text, Pressable, ScrollView, Image } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { ScreenWrapper } from "@/components/layout";
import { CaregiverHeader } from "@/components/CaregiverHeader";
import { useAuthStore } from "@/store/authStore";
import { useChildStore } from "@/store/childStore";
import { useChildren, useChild } from "@/hooks/useChildren";
import { useChildSchedule } from "@/hooks/useSchedule";
import { useToast } from "@/components/ToastProvider";
import { colors } from "@/constants/theme";
import { LinearGradient } from "expo-linear-gradient";

export default function HomeScreen() {
  const { t } = useTranslation();
  const profile = useAuthStore((s) => s.profile);
  const { selectedChildId, setSelectedChildId } = useChildStore();
  const { showToast } = useToast();

  const { data: children, isLoading: childrenLoading } = useChildren();
  const { data: selectedChild } = useChild(selectedChildId ?? undefined);
  const { data: schedule } = useChildSchedule(selectedChildId ?? undefined);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t("caregiver.goodMorning");
    if (hour < 17) return t("caregiver.goodAfternoon");
    return t("caregiver.goodEvening");
  };

  const firstName = profile?.full_name?.split(" ")[0] || "Sarah";

  const dueDoses = schedule?.filter((d) => d.status === "due") ?? [];
  const givenDoses = schedule?.filter((d) => d.status === "given") ?? [];
  const totalDoses = schedule?.length ?? 0;
  const vaccinationProgress = totalDoses > 0 ? Math.round((givenDoses.length / totalDoses) * 100) : 0;
  const nextDue = dueDoses.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];

  const selectedChildName = selectedChild
    ? [selectedChild.first_name, selectedChild.last_name].filter(Boolean).join(" ")
    : null;

  const initials = selectedChild
    ? [selectedChild.first_name, selectedChild.last_name]
        .filter(Boolean)
        .map((n) => n.charAt(0).toUpperCase())
        .join("")
    : "?";

  return (
    <ScreenWrapper withSafeArea={false} style={{ backgroundColor: "#F7FAFD" }}>
      <CaregiverHeader />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 110, paddingTop: 16 }}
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

        {children && children.length > 0 && (
          <View style={{ marginBottom: 20 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            >
              {children.map((child) => {
                const isSelected = child.id === selectedChildId;
                const childInitials = [child.first_name, child.last_name]
                  .filter(Boolean)
                  .map((n) => n.charAt(0).toUpperCase())
                  .join("");

                return (
                  <Pressable
                    key={child.id}
                    onPress={() => setSelectedChildId(child.id)}
                    style={{
                      alignItems: "center",
                      gap: 6,
                      opacity: isSelected ? 1 : 0.55,
                    }}
                  >
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: isSelected ? colors.primary : colors.gray[200],
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: isSelected ? 3 : 0,
                        borderColor: "#ffffff",
                        shadowColor: isSelected ? colors.primary : "transparent",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 6,
                        elevation: isSelected ? 4 : 0,
                      }}
                    >
                      {child.photo_url ? (
                        <Image
                          source={{ uri: child.photo_url }}
                          style={{ width: 56, height: 56, borderRadius: 28 }}
                        />
                      ) : (
                        <Text
                          style={{
                            fontSize: 20,
                            fontWeight: "800",
                            color: isSelected ? "#ffffff" : colors.gray[600],
                          }}
                        >
                          {childInitials}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: isSelected ? colors.primary : colors.gray[500],
                      }}
                      numberOfLines={1}
                    >
                      {child.first_name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {children && children.length > 1 && !selectedChildId && (
          <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
            <Text style={{ fontSize: 13, color: colors.gray[400], fontStyle: "italic" }}>
              Select a child above to view their progress
            </Text>
          </View>
        )}

        {selectedChild && (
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
              {t("caregiver.upcomingVaccine")}
            </Text>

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
                    <Text style={{ fontWeight: "700" }}>
                      {t("caregiver.child")}
                    </Text>
                    <Text style={{ fontWeight: "400" }}> {selectedChildName}</Text>
                  </Text>
                  <Text style={{ color: "#ffffff", fontSize: 14 }}>
                    <Text style={{ fontWeight: "700" }}>
                      {t("caregiver.vaccine")}
                    </Text>
                    <Text style={{ fontWeight: "400" }}>
                      {" "}{nextDue ? `${nextDue.vaccine_name} (Dose ${nextDue.dose_number})` : "All up to date"}
                    </Text>
                  </Text>
                </View>

                <Pressable
                  onPress={() => router.push(`/(main)/(caregiver)/child-detail?id=${selectedChild.id}`)}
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
                    {t("caregiver.viewDetails")}
                  </Text>
                </Pressable>
              </View>

              <Image
                source={require("@assets/svgs/injection child.png")}
                style={{ width: 116, height: 116 }}
                resizeMode="contain"
              />
            </View>
          </LinearGradient>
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
