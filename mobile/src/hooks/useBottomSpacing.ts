import { useSafeAreaInsets } from "react-native-safe-area-context"
import { TAB_BAR_HEIGHT } from "@/constants/layout"

/** Breathing room added on top of the system navigation bar / tab bar. */
const CONTENT_GAP = 24

/**
 * Inset-aware bottom spacing for scroll/list content.
 *
 * Android edge-to-edge draws app content behind the system navigation bar. The
 * bottom inset is ~0 with gesture navigation but ~48px with 3-button navigation,
 * so any hardcoded `paddingBottom` that looks fine on a gesture device gets
 * covered by the nav bar (and the floating tab bar) on a button-nav device.
 *
 * Use these values for the bottom padding of the root scroll container:
 *  - `screenSpacing`  — screens WITHOUT the floating tab bar (clears the nav bar).
 *  - `tabBarSpacing`  — screens UNDER the floating tab bar (clears tab bar + nav bar).
 *  - `bottomInset`    — raw inset, for one-off bottom-anchored buttons / sheets.
 */
export function useBottomSpacing() {
  const insets = useSafeAreaInsets()

  return {
    bottomInset: insets.bottom,
    screenSpacing: insets.bottom + CONTENT_GAP,
    tabBarSpacing: TAB_BAR_HEIGHT + insets.bottom + CONTENT_GAP,
  }
}
