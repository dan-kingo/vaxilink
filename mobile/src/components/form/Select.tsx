import { View, Text, TouchableOpacity } from "react-native"
import { ChevronDown } from "lucide-react-native"
import { useController, useFormContext } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { FormField } from "./FormField"

type SelectOption = {
  label: string
  value: string
}

type SelectProps = {
  name: string
  label: string
  options: SelectOption[]
  placeholder?: string
  required?: boolean
  onPress?: () => void
}

export function Select({ name, label, options, placeholder = "Select...", required, onPress }: SelectProps) {
  const { t } = useTranslation()
  const { control } = useFormContext()
  const { field, fieldState } = useController({ control, name })

  const selected = options.find((o) => o.value === field.value)

  return (
    <FormField label={label} error={fieldState.error} required={required}>
      <TouchableOpacity
        onPress={onPress}
        className={`flex-row items-center rounded-lg border bg-white px-3 py-2.5 ${
          fieldState.error ? "border-red-300" : "border-gray-300"
        }`}
      >
        <Text className={`flex-1 text-base ${selected ? "text-gray-900" : "text-gray-400"}`}>
          {selected?.label ?? (placeholder === "Select..." ? t("common.select") : placeholder)}
        </Text>
        <ChevronDown size={18} color="#9ca3af" />
      </TouchableOpacity>
    </FormField>
  )
}
