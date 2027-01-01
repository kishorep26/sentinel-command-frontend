import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

process.env.NEXT_PUBLIC_API_URL = 'http://localhost:8000'
process.env.NEXT_PUBLIC_API_KEY = 'test-key'

// Mock WebSocket globally before store import
class MockWebSocket {
  static instances: MockWebSocket[] = []
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: ((e: { code: number }) => void) | null = null
  onerror: ((e: Event) => void) | null = null
  readyState = WebSocket.CONNECTING
  // Like a browser socket: closing it fires onclose.
  close = vi.fn(() => this.onclose?.({ code: 1000 }))
  send = vi.fn()
  constructor() {
    MockWebSocket.instances.push(this)
  }
}
vi.stubGlobal('WebSocket', MockWebSocket)

const AGENT = { id: 1, name: 'Fire Engine 1', type: 'fire', status: 'available' }
const STATS = { total_incidents: 0, active_incidents: 0, resolved_incidents: 0, average_response_time: 0, total_agents: 1, active_agents: 0 }

/** A backend that answers every state request. Returns the fetch mock, to count calls. */
function backendUp() {
  const fetchMock = vi.fn(async (url: string | URL) => {
    const path = String(url)
    const body = path.endsWith('/agents') ? [AGENT] : path.endsWith('/stats') ? STATS : []
    return { ok: true, status: 200, json: async () => body } as Response
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const { noDataText, useSentinel, POLL_INTERVAL_MS, WS_MAX_RETRIES, WS_RETRY_MS, WS_SILENT_MS } = await import('@/app/store/sentinel')

const lastSocket = () => MockWebSocket.instances[MockWebSocket.instances.length - 1]
const refreshes = (fetchMock: ReturnType<typeof backendUp>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/agents')).length

describe('SentinelStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    MockWebSocket.instances = []
    useSentinel.getState().disconnect()
    useSentinel.setState({
      incidents: [],
      agents: [],
      stats: { total_incidents: 0, active_incidents: 0, resolved_incidents: 0, average_response_time: 0, total_agents: 0, active_agents: 0 },
      history: [],
      connected: false,
    })
  })

  afterEach(() => {
    useSentinel.getState().disconnect()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.stubGlobal('WebSocket', MockWebSocket)
  })

  it('initializes with empty state', () => {
    const state = useSentinel.getState()
    expect(state.incidents).toEqual([])
    expect(state.agents).toEqual([])
    expect(state.connected).toBe(false)
  })

  it('_applyUpdate merges partial updates', () => {
    const store = useSentinel.getState()
    store._applyUpdate({
      incidents: [{ id: 1, type: 'fire', location: { lat: 0, lon: 0 }, description: 'test', status: 'active', timestamp: '' }],
      agents: [],
      stats: { total_incidents: 1, active_incidents: 1, resolved_incidents: 0, average_response_time: 0, total_agents: 0, active_agents: 0 },
      history: [],
    })
    const updated = useSentinel.getState()
    expect(updated.incidents).toHaveLength(1)
    expect(updated.incidents[0].type).toBe('fire')
    expect(updated.stats.total_incidents).toBe(1)
  })

  it('connect creates a WebSocket', () => {
    backendUp()
    useSentinel.getState().connect()
    expect(useSentinel.getState()._ws).toBeInstanceOf(MockWebSocket)
  })

  it('disconnect closes WebSocket', () => {
    backendUp()
    useSentinel.getState().connect()
    const ws = useSentinel.getState()._ws as unknown as MockWebSocket
    useSentinel.getState().disconnect()
    expect(ws.close).toHaveBeenCalled()
    expect(useSentinel.getState()._ws).toBeNull()
  })

  // The bug this guards against: Vercel accepts the socket and the serverless backend never
  // writes to it. The dashboard used to wait for the socket to fail before loading anything.
  it('loads state over HTTP even when the socket opens and stays silent', async () => {
    const fetchMock = backendUp()
    useSentinel.getState().connect()
    lastSocket().onopen?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(useSentinel.getState().agents).toHaveLength(1)
    expect(useSentinel.getState().connected).toBe(true)

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(refreshes(fetchMock)).toBe(3) // the first load, then two polls
  })

  it('closes a socket that stays silent and keeps polling', async () => {
    const fetchMock = backendUp()
    useSentinel.getState().connect()
    const ws = lastSocket()
    ws.onopen?.()
    await vi.advanceTimersByTimeAsync(WS_SILENT_MS)
    expect(ws.close).toHaveBeenCalled()
    const before = refreshes(fetchMock)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(refreshes(fetchMock)).toBeGreaterThan(before)
  })

  it('lets the socket take over once it delivers state, and polls again when it drops', async () => {
    const fetchMock = backendUp()
    useSentinel.getState().connect()
    const ws = lastSocket()
    ws.onopen?.()
    await vi.advanceTimersByTimeAsync(0)
    ws.onmessage?.({ data: JSON.stringify({ agents: [AGENT, { ...AGENT, id: 2 }] }) })
    expect(useSentinel.getState().agents).toHaveLength(2)

    const whileLive = refreshes(fetchMock)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3)
    expect(refreshes(fetchMock)).toBe(whileLive) // push only: no polling

    ws.onclose?.({ code: 1006 })
    await vi.advanceTimersByTimeAsync(0)
    expect(refreshes(fetchMock)).toBe(whileLive + 1) // dropped: back to HTTP at once
  })

  it('stops retrying a refused socket and stays on polling', async () => {
    const fetchMock = backendUp()
    useSentinel.getState().connect()
    for (let i = 0; i < WS_MAX_RETRIES; i++) {
      lastSocket().onclose?.({ code: 1006 }) // handshake refused
      await vi.advanceTimersByTimeAsync(WS_RETRY_MS)
    }
    expect(MockWebSocket.instances).toHaveLength(WS_MAX_RETRIES)
    expect(useSentinel.getState()._ws).toBeNull()
    await vi.advanceTimersByTimeAsync(WS_RETRY_MS * 5)
    expect(MockWebSocket.instances).toHaveLength(WS_MAX_RETRIES) // no further attempts

    const before = refreshes(fetchMock)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(refreshes(fetchMock)).toBe(before + 1)
    expect(useSentinel.getState().agents).toHaveLength(1)
  })

  it('keeps the last state on screen when a refresh fails', async () => {
    backendUp()
    useSentinel.getState().connect()
    await vi.advanceTimersByTimeAsync(0)
    expect(useSentinel.getState().agents).toHaveLength(1)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed') }))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(useSentinel.getState().agents).toHaveLength(1)
    expect(useSentinel.getState().connected).toBe(true)
    warn.mockRestore()
  })

  it('says when there is no data, when the server is down, and when data last arrived', async () => {
    useSentinel.setState({ lastUpdate: null, unreachable: false })
    expect(noDataText(useSentinel.getState())).toBe('No data yet')

    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await useSentinel.getState().refresh()
    expect(noDataText(useSentinel.getState())).toBe('Cannot reach the server')

    backendUp()
    await useSentinel.getState().refresh()
    expect(noDataText(useSentinel.getState())).toBeNull()
    expect(useSentinel.getState().lastUpdate).toBe(Date.now())
    expect(useSentinel.getState().unreachable).toBe(false)
  })
})
