import { View, Text, Pressable } from "react-native"
import { VideoView, useVideoPlayer } from "expo-video"
import { Download } from "lucide-react-native"
import { colors } from "@/constants/theme"

interface VideoAttachmentProps {
  fileUrl: string
  fileName: string
  fileSize: number
  onDownload: (url: string, name: string) => void
}

function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

export function VideoAttachment({ fileUrl, fileName, fileSize, onDownload }: VideoAttachmentProps) {
  const player = useVideoPlayer({ uri: fileUrl }, () => {})

  return (
    <View style={{ marginBottom: 12 }}>
      <VideoView
        style={{ width: "100%", height: 240, borderRadius: 8 }}
        player={player}
        nativeControls={true}
        allowsFullscreen={true}
      />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
        <Text style={{ fontSize: 12, color: colors.gray[500] }} numberOfLines={1}>
          {fileName} · {formatFileSize(fileSize)}
        </Text>
        <Pressable
          onPress={() => onDownload(fileUrl, fileName)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 6,
            backgroundColor: pressed ? colors.gray[100] : colors.primaryLight,
          })}
        >
          <Download size={14} color={colors.primary} />
          <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primary }}>Download</Text>
        </Pressable>
      </View>
    </View>
  )
}
