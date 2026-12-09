import { describe, expect, it, vi } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const { credentialedProxyHandler } = vi.hoisted(() => ({ credentialedProxyHandler: vi.fn() }));
vi.mock("utils/proxy/handlers/credentialed", () => ({ default: credentialedProxyHandler }));

import widget from "./widget";

describe("glances widget config", () => {
  it("exports a valid widget config", () => {
    expectWidgetConfigShape(widget);
    expect(widget.allowedEndpoints?.test("3/quicklook")).toBe(true);
    expect(widget.allowedEndpoints?.test("12/cpu")).toBe(true);
    expect(widget.allowedEndpoints?.test("unknown")).toBe(false);
    expect(widget.allowedEndpoints?.test("xxcpuyy")).toBe(false);
    expect(widget.allowedEndpoints?.test("3/cpu/extra")).toBe(false);
    expect(widget.allowedEndpoints?.test("membrane")).toBe(false);
  });

  it("unwraps v5 list responses and passes others through", () => {
    widget.proxyHandler("req", "res");
    const map = credentialedProxyHandler.mock.calls[0][2];
    const json = (value) => Buffer.from(JSON.stringify(value));

    expect(map(json({ data: [{ id: 1 }], _key: "id" }))).toEqual([{ id: 1 }]);
    expect(map(json([{ id: 1 }]))).toEqual([{ id: 1 }]);
    expect(map(json({ total: 1 }))).toEqual({ total: 1 });
  });
});
