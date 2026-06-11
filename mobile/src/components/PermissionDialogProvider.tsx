import { useEffect, useState, type ReactNode } from "react"
import { ConfirmDialog } from "./ConfirmDialog"

export type PermissionDialogConfig = {
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
}

/**
 * Module-level handle to the mounted provider so plain (non-React) code — such
 * as service functions — can trigger the dialog without a hook.
 */
let present: ((config: PermissionDialogConfig) => void) | null = null

/**
 * Imperatively show the custom permission dialog. No-op if the provider is not
 * mounted yet (e.g. before the app tree renders).
 */
export function showPermissionDialog(config: PermissionDialogConfig): void {
  present?.(config)
}

/**
 * Renders a single shared {@link ConfirmDialog} for permission prompts and wires
 * it to the module-level {@link showPermissionDialog} bridge. Mount once near the
 * root of the app, alongside the other global providers.
 */
export function PermissionDialogProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PermissionDialogConfig | null>(null)

  useEffect(() => {
    present = (next) => setConfig(next)
    return () => {
      present = null
    }
  }, [])

  const handleConfirm = () => {
    const onConfirm = config?.onConfirm
    setConfig(null)
    onConfirm?.()
  }

  return (
    <>
      {children}
      <ConfirmDialog
        visible={config !== null}
        title={config?.title ?? ""}
        message={config?.message ?? ""}
        confirmLabel={config?.confirmLabel}
        cancelLabel={config?.cancelLabel}
        onConfirm={handleConfirm}
        onCancel={() => setConfig(null)}
      />
    </>
  )
}
