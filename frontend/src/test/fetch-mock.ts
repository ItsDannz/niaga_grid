export interface MockReply {
  status: number;
  body?: unknown;
}

export type MockRoute = (init: RequestInit) => MockReply;

export interface MockCall {
  url: string;
  init: RequestInit;
}

export function installFetchMock(routes: Record<string, MockRoute>): MockCall[] {
  const calls: MockCall[] = [];
  const fetchMock = jest.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    const route = routes[url];
    if (!route) throw new Error(`Unexpected fetch: ${url}`);
    const { status, body } = route(init);
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText: '',
      text: async () => (body === undefined ? '' : JSON.stringify(body)),
    };
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return calls;
}

export function countCalls(calls: MockCall[], url: string): number {
  return calls.filter((call) => call.url === url).length;
}
