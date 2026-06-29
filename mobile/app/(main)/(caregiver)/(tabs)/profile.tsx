import { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import {
  Users,
  CreditCard,
  MessageSquareText,
  Bell,
  Globe,
  ShieldCheck,
  HelpCircle,
  PhoneCall,
  Heart,
  ChevronRight,
  LogOut,
  User,
  ClipboardList,
  MapPin,
  Activity,
  KeyRound,
} from "lucide-react-native";
import { ScreenWrapper } from "@/components/layout";
import { CaregiverHeader } from "@/components/CaregiverHeader";
import { PhotoSourceDialog } from "@/components/PhotoSourceDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useProfileUpdate } from "@/hooks/useProfileUpdate";
import { useBottomSpacing } from "@/hooks/useBottomSpacing";
import { useEventStream } from "@/hooks/useEventStream";
import { pickImage, takePhoto } from "@/services/mediaService";
import { uploadFile } from "@/api/client";
import { colors } from "@/constants/theme";
import type { MediaFile } from "@/types/media";

type MenuItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  onPress?: () => void;
};

type MenuSection = {
  title: string;
  items: MenuItem[];
};

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { tabBarSpacing } = useBottomSpacing();
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const userEmail = useAuthStore((s) => s.userEmail);
  const logout = useLogout();
  const { refetch, isRefetching } = useProfile();
  const profileUpdate = useProfileUpdate();

  useEventStream("profile.updated", ({ profileId }) => {
    if (profile?.id === profileId) {
      refetch();
    }
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showPhotoSource, setShowPhotoSource] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const rawLogoutMsg = t("main.logoutConfirm");
  const logoutMessage =
    rawLogoutMsg === "main.logoutConfirm"
      ? "Are you sure you want to sign out?"
      : rawLogoutMsg;
  const role = profile?.role ?? "caregiver";
  const iconSize = 22;
  const iconColor = colors.primary;

  const handleAvatarPress = useCallback(() => {
    setShowPhotoSource(true);
  }, []);

  const pickAndUpload = async (source: "camera" | "gallery") => {
    setShowPhotoSource(false);
    const file: MediaFile | null =
      source === "camera" ? await takePhoto() : await pickImage();
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploadRes = await uploadFile(
        "/profiles/avatar",
        file.uri,
        "avatar",
      );
      if (uploadRes.data?.success && uploadRes.data?.data?.avatar_url) {
        const avatarUrl = uploadRes.data.data.avatar_url;
        const res = await profileUpdate.mutateAsync({ avatar_url: avatarUrl });
        if (res?.data?.success) {
          setProfile(res.data.data);
        }
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const accountSectionItems: MenuItem[] =
    role === "caregiver"
      ? [
          {
            id: "manage-children",
            label: t("settings.manageChildren"),
            icon: <Users size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/(caregiver)/children"),
          },
          {
            id: "immunisation-cards",
            label: t("settings.digitalCards"),
            icon: <CreditCard size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/digital-cards"),
          },
          {
            id: "feedback-history",
            label: t("settings.feedbackHistory"),
            icon: <MessageSquareText size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/feedback-history"),
          },
          {
            id: "change-password",
            label: t("changePassword.title"),
            icon: <KeyRound size={iconSize} color={iconColor} />,
            onPress: () => router.push("/(main)/shared/change-password"),
          },
        ]
      : [
          {
            id: "my-assignments",
            label: t("hew.myAssignments"),
            icon: <ClipboardList size={iconSize} color={iconColor} />,
          },
          {
            id: "my-kebeles",
            label: t("hew.myKebeles"),
            icon: <MapPin size={iconSize} color={iconColor} />,
          },
          {
            id: "activity-log",
            label: t("hew.activityLog"),
            icon: <Activity size={iconSize} color={iconColor} />,
          },
          {
            id: "change-password",
            label: t("changePassword.title"),
            icon: <KeyRound size={iconSize} color={iconColor} />,
            onPress: () => router.push("change-password"),
          },
        ];

  const sections: MenuSection[] = [
    { title: t("settings.account"), items: accountSectionItems },
    {
      title: t("settings.preferences"),
      items: [
        {
          id: "notifications",
          label: t("settings.notificationPreferences"),
          icon: <Bell size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/notification-preferences"),
        },
        {
          id: "language",
          label: t("settings.languageSettings"),
          icon: <Globe size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/language-settings"),
        },
        {
          id: "privacy",
          label: t("settings.privacySettings"),
          icon: <ShieldCheck size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/privacy-settings"),
        },
      ],
    },
    {
      title: t("settings.support"),
      items: [
        {
          id: "help",
          label: t("settings.helpCenter"),
          icon: <HelpCircle size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/help-center"),
        },
        {
          id: "contact",
          label: t("settings.contactSupport"),
          icon: <PhoneCall size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/contact-support"),
        },
        {
          id: "about",
          label: t("settings.about"),
          icon: <Heart size={iconSize} color={iconColor} />,
          onPress: () => router.push("/(main)/shared/about"),
        },
      ],
    },
  ];

  return (
    <ScreenWrapper withSafeArea={false}>
      <CaregiverHeader />
      {/* ── Scrollable Content ── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: tabBarSpacing,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
      >
        {/* ── Profile Card ── */}
        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.gray[200],
            padding: 20,
            marginBottom: 20,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {/* Tappable Avatar */}
            <Pressable onPress={handleAvatarPress} disabled={uploadingAvatar}>
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{
                    width: 90,
                    height: 90,
                    borderRadius: 45,
                    borderWidth: 3,
                    borderColor: colors.primary,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 90,
                    height: 90,
                    borderRadius: 45,
                    backgroundColor: colors.gray[100],
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 3,
                    borderColor: colors.primary,
                  }}
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <User size={40} color={colors.gray[400]} />
                  )}
                </View>
              )}
            </Pressable>

            {/* Profile info */}
            <View style={{ flex: 1, marginLeft: 16, gap: 2 }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "700",
                  color: colors.heading,
                }}
              >
                {profile?.full_name ?? "User Name"}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: colors.gray[500],
                  textTransform: "capitalize",
                  marginBottom: 2,
                }}
              >
                {role === "caregiver"
                  ? t("auth.roleCaregiver")
                  : role === "hew"
                    ? t("auth.roleHew")
                    : t("auth.roleAdmin")}
              </Text>
              <Text style={{ fontSize: 13, color: colors.gray[600] }}>
                {profile?.phone ?? t("main.noPhone")}
              </Text>
              <Text style={{ fontSize: 13, color: colors.gray[600] }}>
                {userEmail || "user@email.com"}
              </Text>
              {uploadingAvatar && (
                <Text
                  style={{ fontSize: 11, color: colors.primary, marginTop: 2 }}
                >
                  {t("editProfile.uploadingPhoto")}
                </Text>
              )}
            </View>
          </View>

          {/* Edit Profile Button - full width */}
          <Pressable
            onPress={() => router.push("/(main)/shared/edit-profile")}
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.primaryDark : colors.primary,
              borderRadius: 10,
              paddingVertical: 12,
              alignItems: "center",
              marginTop: 16,
            })}
          >
            <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 15 }}>
              {t("profileCard.editProfile")}
            </Text>
          </Pressable>
        </View>
        {sections.map((section) => (
          <View key={section.title} style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: colors.heading,
                marginBottom: 10,
                paddingLeft: 2,
              }}
            >
              {section.title}
            </Text>
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.gray[200],
                overflow: "hidden",
              }}
            >
              {section.items.map((item, idx) => (
                <Pressable
                  key={item.id}
                  onPress={item.onPress}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 15,
                    paddingHorizontal: 16,
                    backgroundColor: pressed ? colors.gray[50] : "transparent",
                    borderBottomWidth: idx < section.items.length - 1 ? 1 : 0,
                    borderBottomColor: colors.gray[100],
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
                      marginRight: 14,
                    }}
                  >
                    {item.icon}
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "500",
                      color: colors.gray[800],
                    }}
                  >
                    {item.label}
                  </Text>
                  <ChevronRight size={18} color={colors.gray[400]} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* ── Logout Button ── */}
        <Pressable
          onPress={() => setShowLogoutDialog(true)}
          disabled={logout.isPending}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: colors.danger,
            paddingVertical: 14,
            marginTop: 4,
            marginBottom: 8,
            backgroundColor:
              pressed || logout.isPending ? "#FEE2E2" : "transparent",
            opacity: logout.isPending ? 0.7 : 1,
          })}
        >
          {logout.isPending ? (
            <ActivityIndicator color={colors.danger} size="small" />
          ) : (
            <LogOut size={20} color={colors.danger} />
          )}
          <Text
            style={{ fontSize: 16, fontWeight: "600", color: colors.danger }}
          >
            {logout.isPending ? t("main.loggingOut") : t("main.logout")}
          </Text>
        </Pressable>
      </ScrollView>

      <PhotoSourceDialog
        visible={showPhotoSource}
        onSelect={pickAndUpload}
        onCancel={() => setShowPhotoSource(false)}
      />

      <ConfirmDialog
        visible={showLogoutDialog}
        title={t("confirm.title")}
        message={logoutMessage}
        confirmLabel={t("confirm.confirm")}
        cancelLabel={t("confirm.cancel")}
        destructive
        onConfirm={() => {
          setShowLogoutDialog(false);
          logout.mutate();
        }}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </ScreenWrapper>
  );
}
