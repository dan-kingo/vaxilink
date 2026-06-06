import { TextInput, View } from "react-native"
import type { TextInputProps } from "react-native"
import { useController, useFormContext } from "react-hook-form"
import { FormField } from "./FormField"

type InputProps = TextInputProps & {
  name: string
  label: string
  required?: boolean
}

export function Input({ name, label, required, ...props }: InputProps) {
  const { control } = useFormContext()
  const { field, fieldState } = useController({ control, name })

  return (
    <FormField label={label} error={fieldState.error} required={required}>
      <View
        className={`flex-row items-center rounded-lg border bg-white px-3 py-2.5 ${
          fieldState.error ? "border-red-300" : "border-gray-300"
        }`}
      >
        <TextInput
          className="flex-1 text-base text-gray-900"
          value={field.value ?? ""}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          placeholderTextColor="#9ca3af"
          {...props}
        />
      </View>
    </FormField>
  )
}
