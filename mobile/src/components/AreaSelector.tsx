import { useEffect, useCallback, useState } from "react"
import { View, Text, TouchableOpacity, FlatList, Modal } from "react-native"
import { ChevronDown, X } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { getRegions, getZones, getWoredas, getKebeles } from "@/api/locations"
import { useLocationStore } from "@/store/locationStore"
import { LoadingState } from "./LoadingState"
import { ErrorState } from "./ErrorState"
import type { Region, Zone, Woreda, Kebele, LocationSelection } from "@/types/location"

type AreaSelectorProps = {
  selection: LocationSelection
  onChange: (selection: LocationSelection) => void
  disabled?: boolean
}

type PickerLevel = "region" | "zone" | "woreda" | "kebele"

type PickerOption = {
  id: string
  name: string
}

export function AreaSelector({ selection, onChange, disabled }: AreaSelectorProps) {
  const { t } = useTranslation()
  const { regions, setRegions, setZones, setWoredas, setKebeles } = useLocationStore()

  useEffect(() => {
    if (regions.length === 0) {
      getRegions().then(setRegions).catch(() => {})
    }
  }, [regions.length, setRegions])

  const handleSelect = useCallback(
    (level: PickerLevel, id: string) => {
      const next: LocationSelection = { ...selection }

      switch (level) {
        case "region":
          next.regionId = id
          next.zoneId = null
          next.woredaId = null
          next.kebeleId = null
          break
        case "zone":
          next.zoneId = id
          next.woredaId = null
          next.kebeleId = null
          break
        case "woreda":
          next.woredaId = id
          next.kebeleId = null
          break
        case "kebele":
          next.kebeleId = id
          break
      }

      onChange(next)
    },
    [selection, onChange],
  )

  const loadZones = useCallback(
    async (parentId: string) => {
      const zones = await getZones(parentId)
      setZones(parentId, zones)
      return zones.map((z) => ({ id: z.id, name: z.name }))
    },
    [setZones],
  )

  const loadWoredas = useCallback(
    async (parentId: string) => {
      const res = await getWoredas(parentId)
      setWoredas(parentId, res.data)
      return res.data.map((w) => ({ id: w.id, name: w.name }))
    },
    [setWoredas],
  )

  const loadKebeles = useCallback(
    async (parentId: string) => {
      const res = await getKebeles(parentId)
      setKebeles(parentId, res.data)
      return res.data.map((k) => ({ id: k.id, name: k.name }))
    },
    [setKebeles],
  )

  return (
    <View className="gap-3">
      <AreaPicker
        label={t("locations.region")}
        options={regions.map((r) => ({ id: r.id, name: r.name }))}
        selectedId={selection.regionId}
        onSelect={(id) => handleSelect("region", id)}
        disabled={disabled}
      />

      {selection.regionId && (
        <AreaPicker
          label={t("locations.zone")}
          parentId={selection.regionId}
          selectedId={selection.zoneId}
          onSelect={(id) => handleSelect("zone", id)}
          disabled={disabled}
          cacheKey={`zones_${selection.regionId}`}
          onLoad={() => loadZones(selection.regionId!)}
        />
      )}

      {selection.zoneId && (
        <AreaPicker
          label={t("locations.woreda")}
          parentId={selection.zoneId}
          selectedId={selection.woredaId}
          onSelect={(id) => handleSelect("woreda", id)}
          disabled={disabled}
          cacheKey={`woredas_${selection.zoneId}`}
          onLoad={() => loadWoredas(selection.zoneId!)}
        />
      )}

      {selection.woredaId && (
        <AreaPicker
          label={t("locations.kebele")}
          parentId={selection.woredaId}
          selectedId={selection.kebeleId}
          onSelect={(id) => handleSelect("kebele", id)}
          disabled={disabled}
          cacheKey={`kebeles_${selection.woredaId}`}
          onLoad={() => loadKebeles(selection.woredaId!)}
        />
      )}
    </View>
  )
}

type AreaPickerProps = {
  label: string
  parentId?: string
  cacheKey?: string
  options?: PickerOption[]
  selectedId: string | null
  onSelect: (id: string) => void
  disabled?: boolean
  onLoad?: () => Promise<PickerOption[]>
}

function AreaPicker({
  label,
  parentId,
  cacheKey,
  options: staticOptions,
  selectedId,
  onSelect,
  disabled,
  onLoad,
}: AreaPickerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dynamicOptions, setDynamicOptions] = useState<PickerOption[]>([])

  const options = staticOptions ?? dynamicOptions
  const selected = options.find((o) => o.id === selectedId)
  const hasCached = cacheKey ? useLocationStore.getState().zonesByRegion[parentId ?? ""] !== undefined : !!staticOptions

  const handleOpen = useCallback(async () => {
    if (disabled) return
    setError(null)

    if (!hasCached && onLoad) {
      setLoading(true)
      try {
        const result = await onLoad()
        setDynamicOptions(result)
      } catch {
        setError(t("locations.failedToLoadOptions"))
      } finally {
        setLoading(false)
      }
    }

    setOpen(true)
  }, [disabled, hasCached, onLoad, t])

  return (
    <View>
      <Text className="mb-1.5 text-sm font-medium text-gray-700">{label}</Text>
      <TouchableOpacity
        onPress={handleOpen}
        disabled={disabled}
        className={`flex-row items-center rounded-lg border bg-white px-3 py-2.5 ${
          disabled ? "opacity-50" : ""
        } ${error ? "border-red-300" : "border-gray-300"}`}
      >
        <Text className={`flex-1 text-base ${selected ? "text-gray-900" : "text-gray-400"}`}>
          {selected?.name ?? t("common.selectLabelWithEllipsis", { label: label.toLowerCase() })}
        </Text>
        <ChevronDown size={18} color="#9ca3af" />
      </TouchableOpacity>
      {error && <Text className="mt-1 text-xs text-red-500">{error}</Text>}

      <Modal visible={open} animationType="slide" transparent>
        <View className="flex-1 bg-black/50">
          <View className="mt-auto max-h-[60%] rounded-t-2xl bg-white">
            <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
              <Text className="text-lg font-semibold text-gray-900">
                {t("common.selectLabel", { label: label.toLowerCase() })}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View className="py-12">
                <LoadingState message={t("common.loading")} />
              </View>
            ) : error ? (
              <View className="py-8">
                <ErrorState message={error} onRetry={handleOpen} />
              </View>
            ) : options.length === 0 ? (
              <View className="py-12">
                <Text className="text-center text-gray-400">{t("common.noOptions")}</Text>
              </View>
            ) : (
              <FlatList
                data={options}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => {
                      onSelect(item.id)
                      setOpen(false)
                    }}
                    className={`px-4 py-3.5 ${item.id === selectedId ? "bg-blue-50" : ""}`}
                  >
                    <Text
                      className={`text-base ${item.id === selectedId ? "font-semibold text-blue-600" : "text-gray-900"}`}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  )
}
