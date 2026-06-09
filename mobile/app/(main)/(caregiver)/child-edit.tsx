import { useState } from "react"
import { View, Text, Pressable, TextInput, ScrollView, ActivityIndicator } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useLocalSearchParams } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ArrowLeft, Save, User } from "lucide-react-native"
import { useChild } from "@/hooks/useChildren"
import { updateChild, uploadChildPhoto } from "@/api/children"
import { useQueryClient } from "@tanstack/react-query"
import { PhotoPicker } from "@/components/PhotoPicker"
import { LoadingState } from "@/components/LoadingState"
import { ErrorState } from "@/components/ErrorState"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"
import type { MediaFile } from "@/types/media"

export default function ChildEditScreen() {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: child, isLoading, isError, refetch } = useChild(id)
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [photo, setPhoto] = useState<MediaFile | null>(null)
  const [saving, setSaving] = useState(false)
  const [initialized, setInitialized] = useState(false)

  if (child && !initialized) {
    setFirstName(child.first_name)
    setLastName(child.last_name ?? "")
    setInitialized(true)
  }

  async function handleSave() {
    if (!id || !firstName.trim()) return
    setSaving(true)
    try {
      let photoUrl = child?.photo_url ?? null

      if (photo) {
        const uploadRes = await uploadChildPhoto(id, photo.uri)
        if (uploadRes.data.success) {
          photoUrl = uploadRes.data.data.photo_url
        }
      }

      const res = await updateChild(id, {
        first_name: firstName.trim(),
        last_name: lastName.trim() || null,
        photo_url: photoUrl,
      })

      if (res.data.success) {
        queryClient.invalidateQueries({ queryKey: ["child", id] })
        queryClient.invalidateQueries({ queryKey: ["children"] })
        showToast({ title: "Child updated", type: "success" })
        router.back()
      }
    } catch {
      showToast({ title: "Failed to update child", type: "error" })
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
        <View style={{ paddingTop: insets.top + 12, paddingBottom: 12, paddingHorizontal: 20, backgroundColor: "#ffffff", borderBottomWidth: 1, borderBottomColor: "#F1F5F9" }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.heading }}>{t("children.registerChild")}</Text>
        </View>
        <LoadingState />
      </View>
    )
  }

  if (isError || !child) {
    return (
      <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
        <View style={{ paddingTop: insets.top + 12, paddingBottom: 12, paddingHorizontal: 20, backgroundColor: "#ffffff", borderBottomWidth: 1, borderBottomColor: "#F1F5F9" }}>
          <Pressable onPress={() => router.back()}><ArrowLeft size={24} color={colors.heading} /></Pressable>
        </View>
        <ErrorState onRetry={() => refetch()} />
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F7FAFD" }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#F1F5F9",
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: pressed ? colors.gray[100] : "transparent",
            alignItems: "center",
            justifyContent: "center",
          })}
        >
          <ArrowLeft size={24} color={colors.heading} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.heading, marginLeft: 8 }}>
          Edit {child.first_name}
        </Text>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: pressed || saving ? colors.primaryDark : colors.primary,
            borderRadius: 10,
            paddingVertical: 8,
            paddingHorizontal: 14,
            opacity: saving ? 0.7 : 1,
          })}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Save size={18} color="#ffffff" />
          )}
          <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 14 }}>
            {saving ? "Saving..." : "Save"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={{ marginBottom: 24 }}>
          <PhotoPicker value={photo} onChange={setPhoto} />
        </View>

        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.gray[200],
            padding: 20,
          }}
        >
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
              value={firstName}
              onChangeText={setFirstName}
              placeholder="First name"
              placeholderTextColor={colors.gray[400]}
              style={{
                flex: 1,
                fontSize: 15,
                color: colors.gray[800],
                paddingVertical: 0,
              }}
            />
          </View>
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
              <User size={18} color={colors.primary} />
            </View>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              placeholder="Last name"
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
      </ScrollView>
    </View>
  )
}
