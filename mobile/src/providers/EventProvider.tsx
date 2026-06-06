import { createContext, useContext, useEffect, useRef, type ReactNode } from "react"
import { useAuthStore } from "@/store/authStore"
import { EventService } from "@/services/eventService"

const EventContext = createContext<EventService | null>(null)

type EventProviderProps = {
  children: ReactNode
}

export function EventProvider({ children }: EventProviderProps) {
  const serviceRef = useRef<EventService | null>(null)
  const accessToken = useAuthStore((s) => s.session?.accessToken ?? null)

  if (!serviceRef.current) {
    serviceRef.current = new EventService()
  }

  useEffect(() => {
    serviceRef.current?.setToken(accessToken)
  }, [accessToken])

  useEffect(() => {
    return () => {
      serviceRef.current?.destroy()
      serviceRef.current = null
    }
  }, [])

  return <EventContext.Provider value={serviceRef.current}>{children}</EventContext.Provider>
}

export function useEventContext() {
  return useContext(EventContext)
}
