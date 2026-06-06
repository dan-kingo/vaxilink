import * as ImagePicker from "expo-image-picker"
import { Alert } from "react-native"
import { i18n } from "@/locales"
import type { MediaFile } from "@/types/media"

type MediaOptions = {
  allowsEditing?: boolean
  aspect?: [number, number]
  quality?: number
}

const DEFAULT_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.7,
  allowsEditing: true,
  aspect: [1, 1],
}

function toMediaFile(asset: ImagePicker.ImagePickerAsset): MediaFile {
  return {
    uri: asset.uri,
    mimeType: asset.mimeType ?? "image/jpeg",
    fileName: asset.fileName ?? `photo_${Date.now()}.jpg`,
    width: asset.width,
    height: asset.height,
    fileSize: asset.fileSize ?? 0,
  }
}

export async function pickImage(options?: MediaOptions): Promise<MediaFile | null> {
  const permission = await ImagePicker.getMediaLibraryPermissionsAsync()

  if (!permission.granted && !permission.canAskAgain) {
    Alert.alert(
      i18n.t("status.permissionRequired"),
      i18n.t("status.photoLibrarySettingsRequired"),
    )
    return null
  }

  if (!permission.granted) {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!result.granted) {
      Alert.alert(i18n.t("status.permissionDenied"), i18n.t("status.photoLibraryAccessRequired"))
      return null
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    ...DEFAULT_OPTIONS,
    ...options,
  })

  if (result.canceled || !result.assets?.[0]) {
    return null
  }

  return toMediaFile(result.assets[0])
}

export async function takePhoto(options?: MediaOptions): Promise<MediaFile | null> {
  const permission = await ImagePicker.getCameraPermissionsAsync()

  if (!permission.granted && !permission.canAskAgain) {
    Alert.alert(
      i18n.t("status.permissionRequired"),
      i18n.t("status.cameraSettingsRequired"),
    )
    return null
  }

  if (!permission.granted) {
    const result = await ImagePicker.requestCameraPermissionsAsync()
    if (!result.granted) {
      Alert.alert(i18n.t("status.permissionDenied"), i18n.t("status.cameraAccessRequired"))
      return null
    }
  }

  const result = await ImagePicker.launchCameraAsync({
    ...DEFAULT_OPTIONS,
    ...options,
  })

  if (result.canceled || !result.assets?.[0]) {
    return null
  }

  return toMediaFile(result.assets[0])
}
