import { useState } from "react"
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native"
import { router } from "expo-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, ChevronLeft, SkipForward } from "lucide-react-native"
import { ScreenWrapper } from "@/components/layout"
import { useBottomSpacing } from "@/hooks/useBottomSpacing"
import { PhotoPicker } from "@/components/PhotoPicker"
import { useAuthStore } from "@/store/authStore"
import { asyncStorage } from "@/lib/storage"
import { useToast } from "@/components/ToastProvider"
import { colors } from "@/constants/theme"
import type { MediaFile } from "@/types/media"

export default function PhotoOnboardingScreen() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { bottomInset } = useBottomSpacing()
  const setCaregiverOnboardingDone = useAuthStore((s) => s.setCaregiverOnboardingDone)
  const [photo, setPhoto] = useState<MediaFile | null>(null)
  const [uploading, setUploading] = useState(false)

  async function uploadPhoto(file: MediaFile): Promise<string | null> {
    const formData = new FormData()
    formData.append("avatar", {
      uri: file.uri,
      name: file.fileName,
      type: file.mimeType,
    } as unknown as Blob)

    try {
      const { client } = await import("@/api/client")
      const res = await client.post<{ success: boolean; data: { avatar_url: string } }>(
        "/profiles/avatar",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      )
      if (res.data.success) {
        return res.data.data.avatar_url
      }
    } catch {
      // silent - photo is optional
    }
    return null
  }

  async function complete(hasPhoto: boolean) {
    if (hasPhoto && photo) {
      setUploading(true)
      await uploadPhoto(photo)
      setUploading(false)
    }

    await asyncStorage.setCaregiverOnboardingDone()
    setCaregiverOnboardingDone(true)
    showToast({ title: t("caregiverOnboarding.setupComplete"), type: "success" })
    router.replace("/(main)/(caregiver)/(tabs)")
  }

  return (
    <ScreenWrapper withSafeArea={false}>
      <View className="flex-1">
        <View className="flex-row items-center px-4 pt-14 pb-3">
          <Pressable onPress={() => router.back()} className="mr-3 p-1" hitSlop={8}>
            <ChevronLeft size={24} color={colors.heading} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-lg font-bold text-heading">{t("caregiverOnboarding.photoTitle")}</Text>
            <Text className="text-sm text-gray-500">{t("caregiverOnboarding.step3of3")}</Text>
          </View>
        </View>

        <View className="flex-1 px-4 pt-4">
          <Text className="mb-2 text-sm text-gray-600 leading-5">
            {t("caregiverOnboarding.photoDesc")}
          </Text>
          <Text className="mb-6 text-xs text-gray-400">{t("caregiverOnboarding.photoOptional")}</Text>

          <PhotoPicker value={photo} onChange={setPhoto} />

          <View className="flex-1" />

          {/* Actions */}
          <View className="gap-3" style={{ paddingBottom: bottomInset + 16 }}>
            <Pressable
              onPress={() => complete(true)}
              disabled={!photo || uploading}
              className={`h-14 flex-row items-center justify-center rounded-full bg-primary gap-2 ${
                !photo || uploading ? "opacity-60" : ""
              }`}
            >
              {uploading ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <>
                  <Text className="text-base font-semibold text-white">
                    {photo ? t("caregiverOnboarding.saveAndComplete") : t("caregiverOnboarding.selectPhotoFirst")}
                  </Text>
                  <ArrowRight size={20} color={colors.white} />
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => complete(false)}
              className="h-12 flex-row items-center justify-center gap-1.5"
            >
              <SkipForward size={18} color={colors.gray[500]} />
              <Text className="text-sm font-medium text-gray-500">{t("caregiverOnboarding.skipForNow")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScreenWrapper>
  )
}
