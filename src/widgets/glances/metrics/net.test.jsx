// @vitest-environment jsdom

import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI, swr } = vi.hoisted(() => ({ useWidgetAPI: vi.fn(), swr: {} }));
vi.mock("utils/proxy/use-widget-api", () => ({
  default: function useWidgetAPIMock(widget, endpoint, options, { onSuccess }) {
    swr.onSuccess = onSuccess;
    return useWidgetAPI(widget, endpoint, options);
  },
}));
vi.mock("next/dynamic", () => ({
  default: () =>
    function ChartMock({ dataPoints }) {
      return <div data-testid="chart">{JSON.stringify(dataPoints)}</div>;
    },
}));

import Component from "./net";

const receiveResponse = (payload) => act(() => swr.onSuccess(payload));
const chartPoints = () => JSON.parse(screen.getAllByTestId("chart").at(-1).textContent);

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

  it("records v5 rates and v4 deltas as chart points via onSuccess", () => {
    const v5 = { _key: "interface_name", data: [{ interface_name: "eth0", bytes_recv: 100, bytes_sent: 50 }] };
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 3, metric: "network:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse(v5);
    expect(chartPoints().at(-1)).toEqual({ a: 800, b: 400 });

    const v4 = [
      { key: "interface_name", interface_name: "eth0", bytes_recv: 100, bytes_sent: 50, time_since_update: 2 },
    ];
    useWidgetAPI.mockReturnValue({ data: v4, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 4, pointsLimit: 3, metric: "network:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse(v4);
    expect(chartPoints().at(-1)).toEqual({ a: 400, b: 200 });
  });

  it("ignores error payloads and unknown interfaces in onSuccess", () => {
    const data = { _key: "interface_name", data: [{ interface_name: "eth0", bytes_recv: 1, bytes_sent: 1 }] };
    useWidgetAPI.mockReturnValue({ data, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 2, metric: "network:eth0" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse({ error: "boom" });
    receiveResponse({ _key: "interface_name", data: [{ interface_name: "wlan0", bytes_recv: 5, bytes_sent: 5 }] });
    expect(chartPoints()).toEqual([
      { a: 0, b: 0 },
      { a: 0, b: 0 },
    ]);
  });
});
