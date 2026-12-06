// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

import Component from "./net";

describe("widgets/glances/metrics/net", () => {
  it("renders a placeholder while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "net:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("uses glances v5 per-second rates without dividing by time_since_update", () => {
    useWidgetAPI.mockReturnValue({
      data: {
        _key: "interface_name",
        time_since_update: 2,
        data: [{ interface_name: "eth0", bytes_recv: 100, bytes_sent: 50 }],
      },
      error: undefined,
    });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "net:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getByText("eth0")).toBeInTheDocument();
    expect(screen.getByText(/^800 docker\.rx$/)).toBeInTheDocument();
    expect(screen.getByText(/^400 docker\.tx$/)).toBeInTheDocument();
  });

  it("divides glances v4 deltas by time_since_update", () => {
    useWidgetAPI.mockReturnValue({
      data: [{ key: "interface_name", interface_name: "eth0", bytes_recv: 100, bytes_sent: 50, time_since_update: 2 }],
      error: undefined,
    });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 4, pointsLimit: 3, metric: "net:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getByText(/^400 docker\.rx$/)).toBeInTheDocument();
    expect(screen.getByText(/^200 docker\.tx$/)).toBeInTheDocument();
  });
});
