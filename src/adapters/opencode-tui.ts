import type * as Plugin from "@opencode/plugin/tui/plugin"
import { isTrackerToast, TrackerRpc } from "./opencode-rpc.js"

const trackerTui: Plugin.Definition = {
  id: "gemini-credit-tracker.tui",
  setup(context) {
    const controller = new AbortController()
    const rpc = context.client.rpc(TrackerRpc)
    const unsubscribe = rpc.events.on(
      "toast",
      (event) => {
        if (controller.signal.aborted || event.location.directory !== context.location?.directory) return
        if (isTrackerToast(event.data)) {
          context.ui.toast.show(event.data)
        }
      },
      { signal: controller.signal },
    )

    return () => {
      controller.abort()
      unsubscribe()
    }
  },
}

export default trackerTui
