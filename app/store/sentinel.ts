'use client'

import { create } from 'zustand'
import { connectWebSocket } from '@/app/lib/ws'
import { api } from '@/app/lib/api'
import type { Agent, Incident, IncidentHistoryEntry, Stats, StateUpdate } from '@/app/types'

const DEFAULT_STATS: Stats = {
  total_incidents: 0,
  active_incidents: 0,
  resolved_incidents: 0,
  average_response_time: 0,
  total_agents: 0,
  active_agents: 0,
}

// State always loads over HTTP first and keeps polling. The WebSocket is an upgrade that
// takes over only once it has delivered a message. It must not be a precondition: a
// serverless host may refuse the socket, or accept it and never send anything, and a
// long-running host only pushes on its next simulation tick (up to 30 s away).
export const POLL_INTERVAL_MS = 8000 // 8 s: frequent enough to feel live, gentle on serverless
export const WS_MAX_RETRIES = 3 // then stay on polling for the rest of the page session
export const WS_RETRY_MS = 3000
export const WS_SILENT_MS = 45_000 // longer than one backend tick with no message: no push here

interface SentinelStore {
  incidents: Incident[]
  agents: Agent[]
  stats: Stats
  history: IncidentHistoryEntry[]
  /** True once state has arrived at least once, over HTTP or the socket. */
  connected: boolean
  /** When state last arrived (ms since 1970), or null if it never has. */
  lastUpdate: number | null
  /** True when the latest attempt to load state failed. */
  unreachable: boolean
  _ws: WebSocket | null
  _reconnectTimer: ReturnType<typeof setTimeout> | null
  _silenceTimer: ReturnType<typeof setTimeout> | null
  _pollTimer: ReturnType<typeof setInterval> | null
  _wsFailures: number

  connect: () => void
  disconnect: () => void
  refresh: () => Promise<void>
  _applyUpdate: (update: StateUpdate) => void
  _openSocket: () => void
  _startPolling: () => void
  _stopPolling: () => void
}

export const useSentinel = create<SentinelStore>((set, get) => ({
  incidents: [],
  agents: [],
  stats: DEFAULT_STATS,
  history: [],
  connected: false,
  lastUpdate: null,
  unreachable: false,
  _ws: null,
  _reconnectTimer: null,
  _silenceTimer: null,
  _pollTimer: null,
  _wsFailures: 0,

  _applyUpdate: (update: StateUpdate) => {
    set({
      incidents: update.incidents ?? get().incidents,
      agents: update.agents ?? get().agents,
      stats: update.stats ?? get().stats,
      history: update.history ?? get().history,
    })
  },

  refresh: async () => {
    try {
      const [incidents, agents, stats, history] = await Promise.all([
        api.incidents.list(),
        api.agents.list(),
        api.analytics.stats(),
        api.analytics.history(),
      ])
      set({ incidents, agents, stats, history, connected: true, lastUpdate: Date.now(), unreachable: false })
    } catch (err) {
      // Keep what is on screen. A cold backend answers on a later poll.
      console.warn('[Sentinel] HTTP refresh failed', err)
      set({ unreachable: true })
    }
  },

  _startPolling: () => {
    if (get()._pollTimer) return
    get().refresh()
    const timer = setInterval(() => get().refresh(), POLL_INTERVAL_MS)
    set({ _pollTimer: timer })
  },

  _stopPolling: () => {
    const t = get()._pollTimer
    if (t) { clearInterval(t); set({ _pollTimer: null }) }
  },

  connect: () => {
    get()._startPolling()
    get()._openSocket()
  },

  _openSocket: () => {
    const state = get()
    if (state._ws || state._wsFailures >= WS_MAX_RETRIES) return

    const clearSilence = () => {
      const t = get()._silenceTimer
      if (t) { clearTimeout(t); set({ _silenceTimer: null }) }
    }
    // An open socket that says nothing is not live. Close it, so the host isn't kept
    // holding a connection it will never write to.
    const watchSilence = () => {
      clearSilence()
      set({ _silenceTimer: setTimeout(() => ws.close(), WS_SILENT_MS) })
    }

    const ws = connectWebSocket(
      (data) => {
        // The socket is delivering state: it takes over from polling.
        get()._applyUpdate(data as unknown as StateUpdate)
        set({ connected: true, lastUpdate: Date.now(), unreachable: false, _wsFailures: 0 })
        get()._stopPolling()
        watchSilence()
      },
      watchSilence,
      () => {
        if (get()._ws !== ws) return // closed by disconnect(), already cleaned up
        clearSilence()
        const failures = get()._wsFailures + 1
        set({ _ws: null, _wsFailures: failures })
        get()._startPolling()
        if (failures >= WS_MAX_RETRIES) {
          console.info('[Sentinel] No live socket after', failures, 'attempts; staying on HTTP polling')
          return
        }
        set({ _reconnectTimer: setTimeout(() => get()._openSocket(), WS_RETRY_MS) })
      },
    )
    set({ _ws: ws })
  },

  disconnect: () => {
    const { _ws, _reconnectTimer, _silenceTimer } = get()
    if (_reconnectTimer) clearTimeout(_reconnectTimer)
    if (_silenceTimer) clearTimeout(_silenceTimer)
    set({ _ws: null, connected: false, _reconnectTimer: null, _silenceTimer: null, _wsFailures: 0 })
    _ws?.close()
    get()._stopPolling()
  },
}))

/** What a panel says while there is nothing true to show yet, or null once there is. */
export function noDataText(s: Pick<SentinelStore, 'connected' | 'unreachable'>): string | null {
  if (s.connected) return null
  return s.unreachable ? 'Cannot reach the server' : 'No data yet'
}
