import { beforeEach, describe, expect, it, vi } from "vitest";

import createMockRes from "test-utils/create-mock-res";

const { getServiceWidget, validateWidgetData, logger, wsState } = vi.hoisted(() => ({
  getServiceWidget: vi.fn(),
  validateWidgetData: vi.fn(() => true),
  logger: { debug: vi.fn(), error: vi.fn(), warn: vi.fn() },
  wsState: { unreachable: false, sockets: [] },
}));

vi.mock("utils/logger", () => ({
  default: () => logger,
}));
vi.mock("utils/config/service-helpers", () => ({
  default: getServiceWidget,
}));
vi.mock("utils/proxy/validate-widget-data", () => ({
  default: validateWidgetData,
}));
vi.mock("utils/proxy/handlers/credentialed", () => ({
  default: vi.fn(),
}));
vi.mock("widgets/widgets", () => ({
  default: {
    truenas: {
      wsAPI: "{url}/websocket",
      mappings: {
        stats: { endpoint: "stats", wsMethod: "system.info" },
      },
    },
  },
}));

vi.mock("ws", () => {
  class FakeWebSocket {
    static OPEN = 1;

    constructor(url, options) {
      this.url = url;
      this.options = options;
      this._handlers = new Map();
      this.readyState = 0;
      this.closed = false;
      this.terminated = false;
      wsState.sockets.push(this);
    }
    on(event, cb) {
      const set = this._handlers.get(event) ?? new Set();
      set.add(cb);
      this._handlers.set(event, set);
      if (event === "open" && !wsState.unreachable) {
        queueMicrotask(() => {
          this.readyState = FakeWebSocket.OPEN;
          cb();
        });
      }
    }
    // Mirrors Node's EventEmitter: an "error" with no listener throws.
    emit(event, ...args) {
      const set = this._handlers.get(event);
      if (event === "error" && (!set || set.size === 0)) {
        throw args[0];
      }
      if (set) [...set].forEach((cb) => cb(...args));
    }
    off(event, cb) {
      const set = this._handlers.get(event);
      if (set) set.delete(cb);
    }
    send(payload) {
      const msg = JSON.parse(payload);
      let result = true;
      if (msg.method === "system.info") {
        result = { ok: true };
      }
      queueMicrotask(() => {
        const set = this._handlers.get("message");
        if (!set) return;
        set.forEach((cb) => cb(JSON.stringify({ id: msg.id, result })));
      });
    }
    close() {
      this.closed = true;
    }
    terminate() {
      this.terminated = true;
    }
  }

  return { default: FakeWebSocket };
});

import truenasProxyHandler from "./proxy";

describe("widgets/truenas/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    validateWidgetData.mockReturnValue(true);
    wsState.unreachable = false;
    wsState.sockets.length = 0;
  });

  it("uses websocket calls for v2+ and returns JSON result", async () => {
    getServiceWidget.mockResolvedValue({
      type: "truenas",
      url: "http://tn",
      version: 2,
      key: "apikey",
    });

    const req = { query: { group: "g", service: "svc", endpoint: "stats", index: "0" } };
    const res = createMockRes();

    await truenasProxyHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const [ws] = wsState.sockets;
    expect(ws.closed).toBe(true);
    expect(ws.terminated).toBe(false);
  });

  it("does not throw when the socket errors after the open wait times out", async () => {
    vi.useFakeTimers();
    wsState.unreachable = true;
    getServiceWidget.mockResolvedValue({
      type: "truenas",
      url: "http://tn",
      version: 2,
      key: "apikey",
    });

    const req = { query: { group: "g", service: "svc", endpoint: "stats", index: "0" } };
    const res = createMockRes();

    const pending = truenasProxyHandler(req, res);
    await vi.advanceTimersByTimeAsync(10000);
    await pending;

    expect(res.statusCode).toBe(500);
    const [ws] = wsState.sockets;
    expect(ws.options.handshakeTimeout).toBe(10000);
    expect(ws.closed).toBe(false);
    expect(ws.terminated).toBe(true);

    // A late OS-level connect timeout must not become an uncaught exception.
    const err = Object.assign(new Error("connect ETIMEDOUT 192.0.2.1:443"), { code: "ETIMEDOUT" });
    expect(() => ws.emit("error", err)).not.toThrow();
  });
});
