import AsyncStorage from "@react-native-async-storage/async-storage"
import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import { defaultLanguage, resources, supportedLanguages, type SupportedLanguage } from "./resources"

const LANGUAGE_STORAGE_KEY = "app_language"

function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return supportedLanguages.includes(value as SupportedLanguage)
}

export async function getStoredLanguage() {
  try {
    const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
    return isSupportedLanguage(storedLanguage) ? storedLanguage : defaultLanguage
  } catch {
    return defaultLanguage
  }
}

export async function setStoredLanguage(language: SupportedLanguage) {
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Language persistence is nice-to-have; the active in-memory language still changes.
  }
}

export async function initI18n() {
  if (i18n.isInitialized) return i18n

  try {
    const language = await getStoredLanguage()

    await i18n.use(initReactI18next).init({
      compatibilityJSON: "v4",
      fallbackLng: defaultLanguage,
      defaultNS: "translation",
      ns: ["translation"],
      interpolation: {
        escapeValue: false,
      },
      lng: language,
      resources,
      supportedLngs: supportedLanguages,
      react: {
        useSuspense: false,
      },
    })
  } catch (e) {
    console.error("i18n init failed, reinitializing with defaults:", e)
    if (!i18n.isInitialized) {
      await i18n.use(initReactI18next).init({
        compatibilityJSON: "v4",
        fallbackLng: defaultLanguage,
        defaultNS: "translation",
        ns: ["translation"],
        interpolation: { escapeValue: false },
        lng: defaultLanguage,
        resources,
        supportedLngs: supportedLanguages,
        react: { useSuspense: false },
      })
    }
  }

  return i18n
}

export { default as i18n } from "i18next"
