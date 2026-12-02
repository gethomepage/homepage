// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const summary = {
  queries: 164278,
  blocked: 27599,
  blockedPercent: 16.8,
  cached: 34614,
  cacheHitPercent: 31.1,
  forwarded: 76705,
  nxdomain: 36278,
  servfail: 28,
  activeClients: 57,
};

describe("widgets/telltaledns/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("defaults to four fields and renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const service = { widget: { type: "telltaledns" } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(service.widget.fields).toBeUndefined();
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expect(screen.getByText("telltaledns.queries")).toBeInTheDocument();
    expect(screen.getByText("telltaledns.blocked")).toBeInTheDocument();
    expect(screen.getByText("telltaledns.blockedPercent")).toBeInTheDocument();
    expect(screen.getByText("telltaledns.servfail")).toBeInTheDocument();
  });

  it("renders the summary counts and percentages when loaded", () => {
    useWidgetAPI.mockReturnValue({ data: summary, error: undefined });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "telltaledns" } }} />, {
      settings: { hideErrors: false },
    });

    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expectBlockValue(container, "telltaledns.queries", "164278");
    expectBlockValue(container, "telltaledns.blocked", "27599");
    expectBlockValue(container, "telltaledns.blockedPercent", "16.8");
    expectBlockValue(container, "telltaledns.servfail", "28");
  });

  it("honours configured fields and formats the cache hit percentage", () => {
    useWidgetAPI.mockReturnValue({ data: summary, error: undefined });

    const service = { widget: { type: "telltaledns", fields: ["cacheHitPercent", "activeClients"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(container.querySelectorAll(".service-block")).toHaveLength(2);
    expectBlockValue(container, "telltaledns.cacheHitPercent", "31.1");
    expectBlockValue(container, "telltaledns.activeClients", "57");
  });

  it("degrades to a dash when the API omits a field", () => {
    useWidgetAPI.mockReturnValue({ data: { queries: 1 }, error: undefined });

    const service = { widget: { type: "telltaledns", fields: ["blockedPercent"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expectBlockValue(container, "telltaledns.blockedPercent", "-");
  });

  it("renders the error UI when the API errors", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "Telltale rejected the API token" } });

    renderWithProviders(<Component service={{ widget: { type: "telltaledns" } }} />, {
      settings: { hideErrors: false },
    });

    expect(screen.getAllByText(/widget\.api_error/i).length).toBeGreaterThan(0);
  });
  it("renders an unformatted value for a field it does not know", () => {
    useWidgetAPI.mockReturnValue({ data: { somethingElse: "plain" }, error: undefined });

    const service = { widget: { type: "telltaledns", fields: ["somethingElse"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expectBlockValue(container, "telltaledns.somethingElse", "plain");
  });
});
