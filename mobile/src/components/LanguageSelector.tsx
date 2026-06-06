import { useState } from "react"
import {
  View,
  Text,
  Pressable,
  Modal,
  TouchableWithoutFeedback,
} from "react-native"
import { ChevronDown } from "lucide-react-native"
import { useLanguage, type SupportedLanguage } from "@/locales"

const LANGUAGES: { key: SupportedLanguage; label: string; flag: string }[] = [
  { key: "en", label: "English", flag: "🇬🇧" },
  { key: "am", label: "አማርኛ", flag: "🇪🇹" },
]

export function LanguageSelector() {
  const { language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)

  const current = LANGUAGES.find((l) => l.key === language) ?? LANGUAGES[0]

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        className="z-10 flex-row items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow"
      >
        <Text className="text-base">{current.flag}</Text>
        <Text className="text-sm font-semibold text-[#061D3A]">{current.label}</Text>
        <ChevronDown size={14} color="#061D3A" />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View className="flex-1 items-end bg-black/30 px-5" style={{ paddingTop: 60 }}>
            <TouchableWithoutFeedback>
              <View className="w-44 overflow-hidden rounded-xl bg-white shadow-lg">
                {LANGUAGES.map((lang, index) => (
                  <Pressable
                    key={lang.key}
                    onPress={() => {
                      setLanguage(lang.key)
                      setOpen(false)
                    }}
                    className={`flex-row items-center gap-3 px-4 py-3 ${
                      index < LANGUAGES.length - 1 ? "border-b border-gray-100" : ""
                    } ${lang.key === language ? "bg-blue-50" : ""}`}
                  >
                    <Text className="text-lg">{lang.flag}</Text>
                    <Text
                      className={`text-sm ${
                        lang.key === language
                          ? "font-semibold text-blue-700"
                          : "font-medium text-gray-800"
                      }`}
                    >
                      {lang.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  )
}
