import { useState, useCallback } from "react"
import { View, Text, TouchableOpacity, Image, Alert } from "react-native"
import { Camera, X } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { pickImage, takePhoto } from "@/services/mediaService"
import type { MediaFile } from "@/types/media"

type PhotoPickerProps = {
  value: MediaFile | null
  onChange: (file: MediaFile | null) => void
  size?: number
  label?: string
}

export function PhotoPicker({ value, onChange, size = 120, label }: PhotoPickerProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  const handleSelect = useCallback(
    (source: "camera" | "gallery") => {
      setLoading(true)
      const action = source === "camera" ? takePhoto() : pickImage()
      action
        .then((file) => {
          if (file) onChange(file)
        })
        .finally(() => setLoading(false))
    },
    [onChange],
  )

  const handlePress = useCallback(() => {
    Alert.alert(t("common.addPhoto"), t("common.chooseSource"), [
      { text: t("common.camera"), onPress: () => handleSelect("camera") },
      { text: t("common.gallery"), onPress: () => handleSelect("gallery") },
      { text: t("common.cancel"), style: "cancel" },
    ])
  }, [handleSelect, t])

  const handleRemove = useCallback(() => {
    onChange(null)
  }, [onChange])

  return (
    <View className="items-center gap-2">
      {label && <Text className="text-sm font-medium text-gray-700">{label}</Text>}

      <TouchableOpacity
        onPress={handlePress}
        disabled={loading}
        className="relative items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-gray-300 bg-gray-50"
        style={{ width: size, height: size }}
      >
        {value ? (
          <>
            <Image source={{ uri: value.uri }} className="h-full w-full" resizeMode="cover" />
            <TouchableOpacity
              onPress={handleRemove}
              className="absolute -right-1 -top-1 rounded-full bg-white p-1 shadow-sm"
            >
              <X size={16} color="#ef4444" />
            </TouchableOpacity>
          </>
        ) : (
          <View className="items-center gap-1">
            <Camera size={size * 0.3} color="#9ca3af" />
            <Text className="text-xs text-gray-400">{t("common.tapToAdd")}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  )
}
