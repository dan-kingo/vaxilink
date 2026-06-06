import { useEffect } from "react"
import { useEventContext } from "@/providers/EventProvider"
import type { SseEventName, SseEventPayloads } from "@/types/events"

export function useEventStream<T extends SseEventName>(
  event: T,
  handler: (data: SseEventPayloads[T]) => void,
) {
  const service = useEventContext()

  useEffect(() => {
    if (!service) return
    return service.subscribe(event, handler)
  }, [service, event, handler])
}
