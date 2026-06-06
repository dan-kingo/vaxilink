import type { ReactNode } from "react"
import { View, Text } from "react-native"
import type { FieldError } from "react-hook-form"

type FormFieldProps = {
  label: string
  error?: FieldError
  children: ReactNode
  required?: boolean
}

export function FormField({ label, error, children, required }: FormFieldProps) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-sm font-medium text-gray-700">
        {label}
        {required && <Text className="text-red-500"> *</Text>}
      </Text>
      {children}
      {error && <Text className="mt-1 text-xs text-red-500">{error.message}</Text>}
    </View>
  )
}
