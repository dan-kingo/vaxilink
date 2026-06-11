import { Linking } from "react-native"
import * as Location from "expo-location"
import * as ImagePicker from "expo-image-picker"
import { i18n } from "@/locales"
import { showPermissionDialog } from "@/components/PermissionDialogProvider"

/**
 * Permission kinds that map to a localized title/message under the
 * `permissions.*` i18n namespace.
 */
export type PermissionKind = "location" | "camera" | "photoLibrary" | "notifications"

/**
 * Opens the OS settings page for this app so the user can grant a permission
 * they previously denied.
 */
export function openAppSettings(): void {
  // Linking.openSettings() resolves to the app's settings screen on both
  // iOS and Android.
  Linking.openSettings().catch(() => {
    // Best-effort: nothing else we can do if the OS refuses to open settings.
  })
}

/**
 * Shows a friendly explanation that the app needs a permission to work
 * properly, with a primary action that takes the user straight to Settings.
 *
 * Uses the in-app custom dialog (not the native Alert). Use this instead of
 * surfacing a raw error when a permission is denied.
 */
export function showPermissionDeniedAlert(kind: PermissionKind): void {
  showPermissionDialog({
    title: i18n.t(`permissions.${kind}.title`),
    message: i18n.t(`permissions.${kind}.message`),
    confirmLabel: i18n.t("permissions.openSettings"),
    cancelLabel: i18n.t("permissions.notNow"),
    onConfirm: openAppSettings,
  })
}

/**
 * Requests foreground location permission. If the user denies it, shows the
 * "open settings" guidance alert instead of an error.
 *
 * @returns true if permission is granted, false otherwise.
 */
export async function ensureLocationPermission(): Promise<boolean> {
  const existing = await Location.getForegroundPermissionsAsync()
  if (existing.granted) return true

  // Only ask the OS prompt if we still can; otherwise jump straight to the
  // settings guidance (Android/iOS stop showing the prompt after a denial).
  if (existing.canAskAgain) {
    const result = await Location.requestForegroundPermissionsAsync()
    if (result.granted) return true
  }

  showPermissionDeniedAlert("location")
  return false
}

/**
 * Requests camera permission, guiding the user to Settings if denied.
 *
 * @returns true if permission is granted, false otherwise.
 */
export async function ensureCameraPermission(): Promise<boolean> {
  const existing = await ImagePicker.getCameraPermissionsAsync()
  if (existing.granted) return true

  if (existing.canAskAgain) {
    const result = await ImagePicker.requestCameraPermissionsAsync()
    if (result.granted) return true
  }

  showPermissionDeniedAlert("camera")
  return false
}

/**
 * Requests photo library permission, guiding the user to Settings if denied.
 *
 * @returns true if permission is granted, false otherwise.
 */
export async function ensurePhotoLibraryPermission(): Promise<boolean> {
  const existing = await ImagePicker.getMediaLibraryPermissionsAsync()
  if (existing.granted) return true

  if (existing.canAskAgain) {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (result.granted) return true
  }

  showPermissionDeniedAlert("photoLibrary")
  return false
}
