import EventSource from "react-native-sse"
import { config } from "@/config"
import type { SseChannel, SseEventName, SseEventPayloads } from "@/types/events"
import type { EventType, EventSourceListener } from "react-native-sse"

type Listener<T extends SseEventName> = (data: SseEventPayloads[T]) => void

const INITIAL_RECONNECT_DELAY = 1000
const MAX_RECONNECT_DELAY = 30000
const BACKOFF_MULTIPLIER = 2

export class EventService {
  private es: EventSource<SseEventName> | null = null
  private token: string | null = null
  private channels: SseChannel[]
  private listeners = new Map<string, Set<Listener<any>>>()
  private reconnectDelay = INITIAL_RECONNECT_DELAY
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private destroyed = false
  private connected = false

  constructor(channels: SseChannel[] = []) {
    this.channels = channels
  }

  setToken(token: string | null) {
    this.token = token
    if (token) {
      this.connect()
    } else {
      this.disconnect()
    }
  }

  subscribe<T extends SseEventName>(event: T, listener: Listener<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(listener)

    if (this.es && this.connected) {
      this.es.addEventListener(event, this.handleEvent as EventSourceListener<SseEventName, EventType<SseEventName>>)
    }

    return () => {
      this.listeners.get(event)?.delete(listener)
      if (this.listeners.get(event)?.size === 0) {
        this.listeners.delete(event)
        this.es?.removeEventListener(event, this.handleEvent as EventSourceListener<SseEventName, EventType<SseEventName>>)
      }
    }
  }

  private connect() {
    if (this.destroyed || !this.token) return
    this.disconnect()

    const url = this.buildUrl()
    this.es = new EventSource<SseEventName>(url, {
      headers: { Authorization: `Bearer ${this.token}` },
      timeout: 0,
    })

    this.es.addEventListener("open", () => {
      this.connected = true
      this.reconnectDelay = INITIAL_RECONNECT_DELAY
    })

    this.es.addEventListener("error", () => {
      this.connected = false
      this.scheduleReconnect()
    })

    this.es.addEventListener("close", () => {
      this.connected = false
      this.scheduleReconnect()
    })

    for (const eventName of this.listeners.keys()) {
      this.es.addEventListener(eventName as SseEventName, this.handleEvent as EventSourceListener<SseEventName, EventType<SseEventName>>)
    }
  }

  private handleEvent = (raw: any) => {
    try {
      const data = raw.data ? JSON.parse(raw.data) : {}
      const eventName = raw.type as SseEventName
      const listeners = this.listeners.get(eventName)
      if (listeners) {
        listeners.forEach((fn) => fn(data))
      }
    } catch {
      // ignore malformed events
    }
  }

  private buildUrl(): string {
    const base = `${config.apiUrl}/events`
    if (this.channels.length === 0) return base
    return `${base}?channels=${this.channels.join(",")}`
  }

  private disconnect() {
    this.connected = false
    this.cancelReconnect()
    this.es?.removeAllEventListeners()
    this.es?.close()
    this.es = null
  }

  private scheduleReconnect() {
    if (this.destroyed || !this.token) return
    this.cancelReconnect()
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, this.reconnectDelay)
    this.reconnectDelay = Math.min(
      this.reconnectDelay * BACKOFF_MULTIPLIER,
      MAX_RECONNECT_DELAY,
    )
  }

  private cancelReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  destroy() {
    this.destroyed = true
    this.disconnect()
    this.listeners.clear()
  }
}
