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

import Component from "./sensor";

const receiveResponse = (payload) => act(() => swr.onSuccess(payload));
const chartPoints = () => JSON.parse(screen.getAllByTestId("chart").at(-1).textContent);

describe("widgets/glances/metrics/sensor", () => {
  it("renders a placeholder while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "sensor:CPU" } }} />,
      {
        settings: { hideErrors: false },
      },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("renders a placeholder for a missing sensor without modifying the response", () => {
    const data = [{ label: "Other", value: 42 }];
    useWidgetAPI.mockReturnValue({ data, error: undefined });

    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "sensor:CPU" } }} />,
      { settings: { hideErrors: false } },
    );

    expect(screen.getByText("-")).toBeInTheDocument();
    expect(data).toEqual([{ label: "Other", value: 42 }]);
  });

  it("records the v5 sensor value via onSuccess and ignores errors or unknown labels", () => {
    const v5 = {
      _key: "label",
      data: [{ label: "Package id (mean)", type: "temperature_core", unit: "C", value: 38, warning: 74, critical: 94 }],
    };
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component
        service={{ widget: { chart: true, version: 5, pointsLimit: 2, metric: "sensor:Package id (mean)" } }}
      />,
      { settings: { hideErrors: false } },
    );
    receiveResponse({ error: "boom" });
    receiveResponse({ _key: "label", data: [{ label: "Other", value: 1 }] });
    expect(chartPoints()).toEqual([{ value: null }, { value: null }]);

    receiveResponse(v5);
    expect(chartPoints().at(-1)).toEqual({ value: 38 });
  });
});
