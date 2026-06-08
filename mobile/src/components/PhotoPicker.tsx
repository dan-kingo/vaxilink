import { useState, useCallback } from "react"
import { View, Text, TouchableOpacity, Image } from "react-native"
import { X } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { PhotoSourceDialog } from "@/components/PhotoSourceDialog"
import { pickImage, takePhoto } from "@/services/mediaService"
import { colors } from "@/constants/theme"
import type { MediaFile } from "@/types/media"

type PhotoPickerProps = {
  value: MediaFile | null
  onChange: (file: MediaFile | null) => void
  label?: string
}

export function PhotoPicker({ value, onChange, label }: PhotoPickerProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [showDialog, setShowDialog] = useState(false)

  const handleSelect = useCallback(
    (source: "camera" | "gallery") => {
      setShowDialog(false)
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
    setShowDialog(true)
  }, [])

  const handleRemove = useCallback(() => {
    onChange(null)
  }, [onChange])

  return (
    <View style={{ alignSelf: "stretch", gap: 8 }}>
      {label && <Text style={{ fontSize: 14, fontWeight: "500", color: colors.gray[700] }}>{label}</Text>}

      <TouchableOpacity
        onPress={handlePress}
        disabled={loading}
        activeOpacity={0.7}
        style={{
          width: "100%",
          height: 160,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: colors.gray[300],
          borderStyle: "dashed",
          backgroundColor: colors.gray[50],
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {value ? (
          <>
            <Image source={{ uri: value.uri }} style={{ width: "100%", height: "100%" }}  resizeMode="cover" />
            <TouchableOpacity
              onPress={handleRemove}
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                borderRadius: 20,
                backgroundColor: "#ffffff",
                padding: 6,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <X size={16} color="#ef4444" />
            </TouchableOpacity>
          </>
        ) : (
          <View style={{ alignItems: "center", gap: 8 }}>
            <Image
              source={require("../../assets/svgs/camera image.png")}
              style={{ width: 128, height: 96 }}
              resizeMode="contain"
            />
            <Text style={{ fontSize: 13, color: colors.gray[400] }}>{t("common.tapToAdd")}</Text>
          </View>
        )}
      </TouchableOpacity>

      <PhotoSourceDialog
        visible={showDialog}
        onSelect={handleSelect}
        onCancel={() => setShowDialog(false)}
      />
    </View>
  )
}
