import * as ImagePicker from "expo-image-picker"
import { ensureCameraPermission, ensurePhotoLibraryPermission } from "@/lib/permissions"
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
  const granted = await ensurePhotoLibraryPermission()
  if (!granted) return null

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
  const granted = await ensureCameraPermission()
  if (!granted) return null

  const result = await ImagePicker.launchCameraAsync({
    ...DEFAULT_OPTIONS,
    ...options,
  })

  if (result.canceled || !result.assets?.[0]) {
    return null
  }

  return toMediaFile(result.assets[0])
}
