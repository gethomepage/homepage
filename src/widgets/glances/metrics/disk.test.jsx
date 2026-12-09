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

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({
    t: (key, opts) => (key.endsWith("rate") ? `${key}:${opts?.value}` : key),
  }),
}));

import Component from "./disk";

const receiveResponse = (payload) => act(() => swr.onSuccess(payload));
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
    receiveResponse(v5);
    expect(chartPoints().at(-1)).toEqual({ a: 10, b: 20 });

    const v4 = [{ disk_name: "sda", read_bytes: 20, write_bytes: 40, time_since_update: 2 }];
    useWidgetAPI.mockReturnValue({ data: v4, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 4, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse(v4);
    expect(chartPoints().at(-1)).toEqual({ a: 10, b: 20 });
  });

  it("ignores error payloads and unknown disks in onSuccess", () => {
    const data = { _key: "disk_name", data: [{ disk_name: "sda", read_bytes: 10, write_bytes: 20 }] };
    useWidgetAPI.mockReturnValue({ data, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 2, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse({ error: "boom" });
    receiveResponse({ _key: "disk_name", data: [{ disk_name: "sdb", read_bytes: 1, write_bytes: 1 }] });
    expect(chartPoints()).toEqual([
      { a: 0, b: 0 },
      { a: 0, b: 0 },
    ]);
  });

  it("labels v5 values as bytes per second and v3/v4 values as bits per second", () => {
    const v5 = { _key: "disk_name", data: [{ disk_name: "sda", read_bytes: 10, write_bytes: 20 }] };
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    const { unmount } = renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse(v5);
    expect(screen.getByText("common.byterate:30")).toBeInTheDocument();
    unmount();

    const v4 = [{ disk_name: "sda", read_bytes: 20, write_bytes: 40, time_since_update: 2 }];
    useWidgetAPI.mockReturnValue({ data: v4, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 4, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse(v4);
    expect(screen.getByText("common.bitrate:30")).toBeInTheDocument();
  });
});
