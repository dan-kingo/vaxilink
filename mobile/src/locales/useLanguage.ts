import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { setStoredLanguage } from "./i18n"
import { defaultLanguage, supportedLanguages, type SupportedLanguage } from "./resources"

export function useLanguage() {
  const { i18n } = useTranslation()
  const language = supportedLanguages.includes(i18n.language as SupportedLanguage)
    ? (i18n.language as SupportedLanguage)
    : defaultLanguage

  const setLanguage = useCallback(
    async (nextLanguage: SupportedLanguage) => {
      await i18n.changeLanguage(nextLanguage)
      await setStoredLanguage(nextLanguage)
    },
    [i18n],
  )

  const toggleLanguage = useCallback(async () => {
    await setLanguage(language === "en" ? "am" : "en")
  }, [language, setLanguage])

  return {
    language,
    setLanguage,
    supportedLanguages,
    toggleLanguage,
  }
}
