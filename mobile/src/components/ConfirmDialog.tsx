import { Modal, Pressable, Text, View } from "react-native"
import { AlertTriangle } from "lucide-react-native"
import { colors } from "@/constants/theme"

type ConfirmDialogProps = {
  visible: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full rounded-2xl bg-white px-6 pb-6 pt-8 shadow-lg">
          {destructive && (
            <View className="mb-3 items-center">
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: "#fef2f2",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 4,
                }}
              >
                <AlertTriangle size={24} color={colors.danger} />
              </View>
            </View>
          )}

          <Text
            style={{
              fontSize: 17,
              fontWeight: "700",
              color: colors.heading,
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            {title}
          </Text>

          <Text
            style={{
              fontSize: 14,
              color: colors.gray[500],
              textAlign: "center",
              lineHeight: 20,
              marginBottom: 24,
            }}
          >
            {message}
          </Text>

          <View className="flex-row gap-3">
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => ({
                flex: 1,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.gray[200],
                paddingVertical: 14,
                alignItems: "center",
                backgroundColor: pressed ? colors.gray[50] : "transparent",
              })}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "600",
                  color: colors.gray[600],
                }}
              >
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => ({
                flex: 1,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: "center",
                backgroundColor: pressed
                  ? (destructive ? "#dc2626" : colors.primaryDark)
                  : (destructive ? colors.danger : colors.primary),
              })}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "600",
                  color: "#ffffff",
                }}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
