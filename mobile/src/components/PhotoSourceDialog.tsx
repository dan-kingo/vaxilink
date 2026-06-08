import { Modal, Pressable, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"
import { Camera, ImageIcon, X } from "lucide-react-native"
import { colors } from "@/constants/theme"

type PhotoSourceDialogProps = {
  visible: boolean
  onSelect: (source: "camera" | "gallery") => void
  onCancel: () => void
}

export function PhotoSourceDialog({ visible, onSelect, onCancel }: PhotoSourceDialogProps) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(232, 240, 254, 0.85)" }} onPress={onCancel}>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            style={{
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 24,
              paddingBottom: insets.bottom + 16,
              paddingHorizontal: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 20,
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

            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: colors.heading,
                textAlign: "center",
                marginBottom: 24,
              }}
            >
              {t("common.addPhoto")}
            </Text>

            <Pressable
              onPress={() => onSelect("camera")}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderRadius: 14,
                backgroundColor: pressed ? colors.gray[50] : "transparent",
                marginBottom: 4,
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: "#EBF3FF",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Camera size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }}>
                  {t("common.camera")}
                </Text>
                <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 1 }}>
                  {t("status.cameraAccessRequired")}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => onSelect("gallery")}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderRadius: 14,
                backgroundColor: pressed ? colors.gray[50] : "transparent",
                marginBottom: 8,
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: "#E8F6EE",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ImageIcon size={22} color="#059669" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: colors.gray[800] }}>
                  {t("common.gallery")}
                </Text>
                <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 1 }}>
                  {t("status.photoLibraryAccessRequired")}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={onCancel}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                paddingVertical: 14,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: "#EF4444",
                backgroundColor: pressed ? "#FEF2F2" : "transparent",
              })}
            >
              <X size={18} color="#EF4444" />
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#EF4444" }}>
                {t("common.cancel")}
              </Text>
            </Pressable>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  )
}
