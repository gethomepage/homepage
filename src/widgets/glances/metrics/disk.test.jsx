// @vitest-environment jsdom

import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
// Render chart data points as JSON so tests can assert what onSuccess recorded.
vi.mock("next/dynamic", () => ({
  default: () =>
    function ChartMock({ dataPoints }) {
      return <div data-testid="chart">{JSON.stringify(dataPoints)}</div>;
    },
}));

import Component from "./disk";

const fireSuccess = (payload) => act(() => useWidgetAPI.mock.calls.at(-1)[3].onSuccess(payload));
const chartPoints = () => JSON.parse(screen.getAllByTestId("chart").at(-1).textContent);

describe("widgets/glances/metrics/disk", () => {
  it("renders a placeholder while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "disk:sda" } }} />,
      {
        settings: { hideErrors: false },
      },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("finds the disk in a glances v5 data envelope", () => {
    useWidgetAPI.mockReturnValue({
      data: { _key: "disk_name", data: [{ disk_name: "sda", read_bytes: 10, write_bytes: 20 }] },
      error: undefined,
    });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.queryByText("-")).not.toBeInTheDocument();
  });

  it("records v5 rates and v4 deltas as data points via onSuccess", () => {
    const v5 = { _key: "disk_name", data: [{ disk_name: "sda", read_bytes: 10, write_bytes: 20 }] };
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    fireSuccess(v5);
    expect(chartPoints().at(-1)).toEqual({ a: 10, b: 20 });

    const v4 = [{ disk_name: "sda", read_bytes: 20, write_bytes: 40, time_since_update: 2 }];
    useWidgetAPI.mockReturnValue({ data: v4, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 4, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    fireSuccess(v4);
    expect(chartPoints().at(-1)).toEqual({ a: 10, b: 20 });
  });

  it("ignores error payloads and unknown disks in onSuccess", () => {
    const data = { _key: "disk_name", data: [{ disk_name: "sda", read_bytes: 10, write_bytes: 20 }] };
    useWidgetAPI.mockReturnValue({ data, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 2, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    fireSuccess({ error: "boom" });
    fireSuccess({ _key: "disk_name", data: [{ disk_name: "sdb", read_bytes: 1, write_bytes: 1 }] });
    expect(chartPoints()).toEqual([
      { a: 0, b: 0 },
      { a: 0, b: 0 },
    ]);
  });
});
