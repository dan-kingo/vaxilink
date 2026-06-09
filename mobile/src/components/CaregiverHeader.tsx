import { useState, useEffect } from "react";
import { View, Text, Pressable, Image, Modal, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, User, X, Syringe, LogOut } from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { useChildStore } from "@/store/childStore";
import { useChildren } from "@/hooks/useChildren";
import { getUnreadCount } from "@/api/notifications";
import { colors } from "@/constants/theme";

export function CaregiverHeader() {
  const insets = useSafeAreaInsets();
  const profile = useAuthStore((s) => s.profile);
  const { selectedChildId, setSelectedChildId } = useChildStore();
  const { data: children } = useChildren();
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const fetchCount = async () => {
      if (!profile?.id) return;
      try {
        const res = await getUnreadCount();
        if (res.data?.success && res.data?.data) {
          setUnreadCount(res.data.data.unread_count);
        }
      } catch {
        // silent
      }
    };
    fetchCount();
  }, [profile?.id]);

  const firstName = profile?.full_name?.split(" ")[0] || "";

  return (
    <>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#F1F5F9",
        }}
      >
        <Image
          source={require("@assets/svgs/vaxilink logo.png")}
          style={{ width: 110, height: 48 }}
          resizeMode="contain"
        />

        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable
            onPress={() => router.push("/(main)/shared/notifications")}
            style={({ pressed }) => ({
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: pressed ? "#F1F5F9" : "transparent",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            })}
          >
            <Bell size={24} color={colors.gray[700]} />
            {unreadCount > 0 && (
              <View
                style={{
                  position: "absolute",
                  top: -2,
                  right: -2,
                  minWidth: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: "#EF4444",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  style={{ fontSize: 11, fontWeight: "800", color: "#ffffff" }}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.85 : 1,
            })}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  borderWidth: 1.5,
                  borderColor: colors.primaryLight,
                }}
              />
            ) : (
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: "#FEF08A",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1.5,
                  borderColor: "#FDE047",
                }}
              >
                <Text
                  style={{ fontSize: 16, fontWeight: "800", color: "#A16207" }}
                >
                  {firstName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
          onPress={() => setMenuOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 12,
              paddingBottom: 40,
              paddingHorizontal: 20,
              maxHeight: "70%",
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.gray[300],
                alignSelf: "center",
                marginBottom: 20,
              }}
            />

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                marginBottom: 20,
              }}
            >
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    borderWidth: 2,
                    borderColor: colors.primaryLight,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: "#FEF08A",
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 2,
                    borderColor: "#FDE047",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: "800",
                      color: "#A16207",
                    }}
                  >
                    {firstName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 17, fontWeight: "700", color: "#1e293b" }}
                >
                  {profile?.full_name || "User"}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.gray[500],
                    marginTop: 1,
                  }}
                >
                  {profile?.role === "caregiver"
                    ? "Caregiver"
                    : profile?.role?.toUpperCase()}
                </Text>
              </View>
              <Pressable
                onPress={() => setMenuOpen(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.gray[100],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} color={colors.gray[500]} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push("/(main)/(caregiver)/profile");
              }}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 14,
                paddingHorizontal: 4,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <User size={20} color={colors.gray[600]} />
              <Text
                style={{ fontSize: 15, fontWeight: "600", color: "#1e293b" }}
              >
                View Profile
              </Text>
            </Pressable>

            <View
              style={{
                height: 1,
                backgroundColor: colors.gray[100],
                marginVertical: 4,
              }}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: colors.gray[400],
                textTransform: "uppercase",
                letterSpacing: 0.5,
                paddingHorizontal: 4,
                paddingTop: 8,
                paddingBottom: 4,
              }}
            >
              Switch Child
            </Text>

            {children && children.length > 0 ? (
              <ScrollView
                style={{ maxHeight: 240 }}
                showsVerticalScrollIndicator={false}
              >
                {children.map((child) => {
                  const isSelected = child.id === selectedChildId;
                  const childName = [child.first_name, child.last_name]
                    .filter(Boolean)
                    .join(" ");
                  const childInitials = [child.first_name, child.last_name]
                    .filter((n): n is string => n !== null)
                    .map((n) => n.charAt(0).toUpperCase())
                    .join("");

                  return (
                    <Pressable
                      key={child.id}
                      onPress={() => {
                        setSelectedChildId(child.id);
                        setMenuOpen(false);
                      }}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        paddingVertical: 12,
                        paddingHorizontal: 4,
                        opacity: pressed ? 0.7 : 1,
                      })}
                    >
                      {child.photo_url ? (
                        <Image
                          source={{ uri: child.photo_url }}
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            borderWidth: isSelected ? 2 : 0,
                            borderColor: colors.primary,
                          }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            backgroundColor: isSelected
                              ? colors.primary
                              : colors.gray[200],
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "700",
                              color: isSelected ? "#ffffff" : colors.gray[600],
                            }}
                          >
                            {childInitials}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: "600",
                            color: isSelected ? colors.primary : "#1e293b",
                          }}
                        >
                          {childName}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.gray[400] }}>
                          {child.sex === "male" ? "Boy" : "Girl"} —{" "}
                          {new Date(child.date_of_birth).toLocaleDateString()}
                        </Text>
                      </View>
                      {isSelected && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: colors.primary,
                          }}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={{ marginTop: 8 }}>
                <Text
                  style={{
                    fontSize: 14,
                    color: colors.gray[500],
                    marginBottom: 12,
                  }}
                >
                  Add your first child to start switching profiles and tracking
                  immunizations.
                </Text>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push("/(main)/(caregiver)/add-child");
                  }}
                  style={({ pressed }) => ({
                    backgroundColor: pressed
                      ? colors.primaryDark
                      : colors.primary,
                    borderRadius: 12,
                    paddingVertical: 12,
                    alignItems: "center",
                  })}
                >
                  <Text style={{ color: "#ffffff", fontWeight: "700" }}>
                    Add First Child
                  </Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
