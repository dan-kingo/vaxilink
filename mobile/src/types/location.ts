export type Region = {
  id: string
  code: string
  name: string
  is_active: boolean
}

export type Zone = {
  id: string
  region_id: string
  code: string
  name: string
  is_active: boolean
}

export type Woreda = {
  id: string
  zone_id: string
  code: string
  name: string
  is_active: boolean
}

export type Kebele = {
  id: string
  woreda_id: string
  code: string
  name: string
  is_active: boolean
}

export type LocationSelection = {
  regionId: string | null
  zoneId: string | null
  woredaId: string | null
  kebeleId: string | null
}
