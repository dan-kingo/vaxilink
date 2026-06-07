import { useState, useEffect } from "react"
import { View, Text, Pressable, ScrollView, TextInput, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { ArrowLeft, Save, User, Phone, AlertCircle, Stethoscope, BadgeCheck, Globe } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useAuthStore } from "@/store/authStore"
import { useProfileUpdate, useCaregiverProfileUpdate, useHewProfileUpdate } from "@/hooks/useProfileUpdate"
import { colors } from "@/constants/theme"

export default function EditProfileScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore((s) => s.profile)
  const role = profile?.role ?? "caregiver"

  const profileUpdate = useProfileUpdate()
  const caregiverUpdate = useCaregiverProfileUpdate()
  const hewUpdate = useHewProfileUpdate()

  const [fullName, setFullName] = useState(profile?.full_name ?? "")
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [emergencyContact, setEmergencyContact] = useState("")
  const [emergencyPhone, setEmergencyPhone] = useState("")
  const [preferredLang, setPreferredLang] = useState("")
  const [supervisorName, setSupervisorName] = useState(profile?.full_name ? "" : "")

  const isSaving = profileUpdate.isPending || caregiverUpdate.isPending || hewUpdate.isPending

  const handleSave = async () => {
    await profileUpdate.mutateAsync({
      full_name: fullName.trim() || undefined,
      phone: phone.trim() || null,
    })

    if (role === "caregiver") {
      await caregiverUpdate.mutateAsync({
        emergency_contact_name: emergencyContact.trim() || null,
        emergency_contact_phone: emergencyPhone.trim() || null,
        preferred_language: preferredLang.trim() || null,
      })
    } else if (role === "hew") {
      await hewUpdate.mutateAsync({
        supervisor_name: supervisorName.trim() || null,
      })
    }

    router.back()
  }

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
          Edit Profile
        </Text>

        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: pressed || isSaving ? colors.primaryDark : colors.primary,
            borderRadius: 10,
            paddingVertical: 8,
            paddingHorizontal: 14,
            opacity: isSaving ? 0.7 : 1,
          })}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Save size={18} color="#ffffff" />
          )}
          <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 14 }}>
            {isSaving ? "Saving..." : "Save"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Personal Information */}
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: colors.gray[500],
            textTransform: "uppercase",
            letterSpacing: 0.5,
            marginBottom: 12,
          }}
        >
          Personal Information
        </Text>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.gray[200],
            overflow: "hidden",
            marginBottom: 24,
          }}
        >
          {/* Full Name */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.gray[100],
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.primaryLight,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <User size={18} color={colors.primary} />
            </View>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              placeholderTextColor={colors.gray[400]}
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
          </View>

          {/* Phone */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderBottomWidth: role === "caregiver" ? 1 : 0,
              borderBottomColor: colors.gray[100],
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.primaryLight,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Phone size={18} color={colors.primary} />
            </View>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone Number"
              placeholderTextColor={colors.gray[400]}
              keyboardType="phone-pad"
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
          </View>

          {/* HEW: Employee Code (read-only) */}
          {role === "hew" && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                paddingHorizontal: 16,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.gray[100],
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                }}
              >
                <BadgeCheck size={18} color={colors.gray[500]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.gray[400],
                    marginBottom: 1,
                  }}
                >
                  Employee Code
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    color: colors.gray[500],
                  }}
                >
                  {profile?.full_name ? "HEW-" + profile.id.slice(0, 8).toUpperCase() : "---"}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Caregiver-specific fields */}
        {role === "caregiver" && (
          <>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: colors.gray[500],
                textTransform: "uppercase",
                letterSpacing: 0.5,
                marginBottom: 12,
              }}
            >
              Emergency Contact
            </Text>

            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.gray[200],
                overflow: "hidden",
                marginBottom: 24,
              }}
            >
              {/* Emergency Contact Name */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.gray[100],
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Stethoscope size={18} color={colors.primary} />
                </View>
                <TextInput
                  value={emergencyContact}
                  onChangeText={setEmergencyContact}
                  placeholder="Emergency Contact Name"
                  placeholderTextColor={colors.gray[400]}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: colors.gray[800],
                    paddingVertical: 0,
                  }}
                />
              </View>

              {/* Emergency Contact Phone */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.gray[100],
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Phone size={18} color={colors.primary} />
                </View>
                <TextInput
                  value={emergencyPhone}
                  onChangeText={setEmergencyPhone}
                  placeholder="Emergency Contact Phone"
                  placeholderTextColor={colors.gray[400]}
                  keyboardType="phone-pad"
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: colors.gray[800],
                    paddingVertical: 0,
                  }}
                />
              </View>

              {/* Preferred Language */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Globe size={18} color={colors.primary} />
                </View>
                <TextInput
                  value={preferredLang}
                  onChangeText={setPreferredLang}
                  placeholder="Preferred Language (e.g. English, Amharic)"
                  placeholderTextColor={colors.gray[400]}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: colors.gray[800],
                    paddingVertical: 0,
                  }}
                />
              </View>
            </View>
          </>
        )}

        {/* HEW-specific fields */}
        {role === "hew" && (
          <>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: colors.gray[500],
                textTransform: "uppercase",
                letterSpacing: 0.5,
                marginBottom: 12,
              }}
            >
              Work Information
            </Text>

            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.gray[200],
                overflow: "hidden",
                marginBottom: 24,
              }}
            >
              {/* Supervisor Name */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Stethoscope size={18} color={colors.primary} />
                </View>
                <TextInput
                  value={supervisorName}
                  onChangeText={setSupervisorName}
                  placeholder="Supervisor Name"
                  placeholderTextColor={colors.gray[400]}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: colors.gray[800],
                    paddingVertical: 0,
                  }}
                />
              </View>
            </View>
          </>
        )}

        {/* Info notice */}
        {role === "hew" && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 10,
              backgroundColor: "#fffbeb",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "#fde68a",
              padding: 14,
              marginBottom: 8,
            }}
          >
            <AlertCircle size={18} color="#d97706" style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 13, color: "#92400e", lineHeight: 18 }}>
              Employee code and kebele assignments can only be changed by an administrator.
            </Text>
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  )
}
