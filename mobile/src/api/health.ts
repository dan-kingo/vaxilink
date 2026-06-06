import { client } from "./client"
import type { ApiSuccess } from "@/types/api"

type HealthData = {
  status: string
  message: string
  env: string
}

type MetricsData = {
  uptime_seconds: number
  rss: number
  heapTotal: number
  heapUsed: number
}

export async function getHealth() {
  const res = await client.get<ApiSuccess<HealthData>>("/health")
  return res.data
}

export async function getMetrics() {
  const res = await client.get<ApiSuccess<MetricsData>>("/metrics")
  return res.data
}
