import { beforeEach, describe, expect, it, vi } from "vitest";

const { httpProxy, getServiceWidget, logger } = vi.hoisted(() => ({
  httpProxy: vi.fn(),
  getServiceWidget: vi.fn(),
  logger: {
    debug: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("utils/logger", () => ({
  default: () => logger,
}));

vi.mock("utils/config/service-helpers", () => ({
  default: getServiceWidget,
}));

vi.mock("utils/proxy/http", () => ({
  httpProxy,
}));

vi.mock("widgets/widgets", () => ({
  default: {
    telltaledns: {
      api: "{url}/api/v1/{endpoint}",
      mappings: {
        summary: { endpoint: "stats/summary", validate: ["queries", "blocked", "blockedPercent"] },
      },
    },
  },
}));

import telltalednsProxyHandler from "./proxy";

const summary = JSON.stringify({ queries: 10, blocked: 2, blockedPercent: 20 });
const summaryBuffer = Buffer.from(summary);

function createRes() {
  const res = {
    statusCode: null,
    body: null,
    headers: {},
  };

  res.setHeader = vi.fn((key, value) => {
    res.headers[key] = value;
    return res;
  });
  res.status = vi.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((body) => {
    res.body = body;
    return res;
  });
  res.send = vi.fn((body) => {
    res.body = body;
    return res;
  });

  return res;
}

function createReq(overrides = {}) {
  return { query: { group: "Network", service: "dns1", index: "0", endpoint: "stats/summary", ...overrides } };
}

describe("widgets/telltaledns/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the agent token as a bearer header and asks for the configured range", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc", range: "7d" });
    httpProxy.mockResolvedValue([200, "application/json", summaryBuffer]);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    const [url, options] = httpProxy.mock.calls[0];
    expect(url).toContain("http://dns1:8053/api/v1/stats/summary?from=");
    const from = new URL(url).searchParams.get("from");
    const ageHours = (Date.now() - new Date(from).getTime()) / 3600000;
    expect(ageHours).toBeGreaterThan(7 * 24 - 1);
    expect(ageHours).toBeLessThan(7 * 24 + 1);
    expect(options.headers.Authorization).toBe("Bearer tt_abc");
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe(summaryBuffer);
  });

  it("defaults to a 24h range", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc" });
    httpProxy.mockResolvedValue([200, "application/json", summaryBuffer]);

    await telltalednsProxyHandler(createReq(), createRes());

    const from = new URL(httpProxy.mock.calls[0][0]).searchParams.get("from");
    const ageHours = (Date.now() - new Date(from).getTime()) / 3600000;
    expect(ageHours).toBeGreaterThan(23);
    expect(ageHours).toBeLessThan(25);
  });

  it("explains a rejected token instead of echoing the upstream body", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_bad" });
    httpProxy.mockResolvedValue([401, "application/json", '{"error":"unauthorized"}']);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.statusCode).toBe(401);
    expect(res.body.error.message).toBe("Telltale rejected the API token");
  });

  it("requires a key", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053" });

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.statusCode).toBe(400);
    expect(httpProxy).not.toHaveBeenCalled();
  });

  it("rejects endpoints that are not mapped", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc" });

    const res = createRes();
    await telltalednsProxyHandler(createReq({ endpoint: "users" }), res);

    expect(res.statusCode).toBe(403);
    expect(httpProxy).not.toHaveBeenCalled();
  });

  it("flags a payload that is missing the metric keys", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc" });
    httpProxy.mockResolvedValue([200, "application/json", '{"ok":true}']);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.body.error.message).toBe("Invalid data");
  });
  it("answers 400 when the proxy is called without a group or service", async () => {
    const res = createRes();
    await telltalednsProxyHandler({ query: { endpoint: "stats/summary" } }, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("Invalid proxy service type");
    expect(httpProxy).not.toHaveBeenCalled();
  });

  it("answers 400 when the service has no telltaledns widget", async () => {
    getServiceWidget.mockResolvedValue(undefined);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("Invalid widget configuration");
    expect(httpProxy).not.toHaveBeenCalled();
  });

  it("answers 502 and names the upstream status when Telltale fails", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc" });
    httpProxy.mockResolvedValue([503, "application/json", '{"detail":"maintenance"}']);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.statusCode).toBe(502);
    expect(res.body.error.message).toBe("Telltale answered HTTP 503");
  });
  it("treats a non-200 success code as a failure rather than passing it through", async () => {
    getServiceWidget.mockResolvedValue({ type: "telltaledns", url: "http://dns1:8053", key: "tt_abc" });
    httpProxy.mockResolvedValue([204, "application/json", Buffer.alloc(0)]);

    const res = createRes();
    await telltalednsProxyHandler(createReq(), res);

    expect(res.statusCode).toBe(502);
    expect(res.body.error.message).toBe("Telltale answered HTTP 204");
  });
});
