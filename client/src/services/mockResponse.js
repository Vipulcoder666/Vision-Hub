const MOCK_LATENCY_MS = 300

/** Resolves like an API call would, so pages handle loading states from the start. */
export function mockResponse(data) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(data)), MOCK_LATENCY_MS)
  })
}
