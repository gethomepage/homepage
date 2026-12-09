// @vitest-environment jsdom

import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next/dynamic", () => ({
  default: () =>
    function ChartMock({ dataPoints, formatter }) {
      return <div data-testid="chart">{formatter(dataPoints.at(-1).a)}</div>;
    },
}));
vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ t: (key, opts) => (opts ? `${key}:${opts.value}` : key) }),
}));

import Component from "./disk";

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

  it.each([
    [4, { disk_name: "sda", read_bytes: 2000, write_bytes: 1000, time_since_update: 2 }],
    [5, { disk_name: "sda", read_bytes: 1000, write_bytes: 500 }],
  ])("shows v%i disk throughput as a byte rate", (version, sample) => {
    let onSuccess;
    useWidgetAPI.mockImplementation((widget, endpoint, options, callbacks) => {
      onSuccess = callbacks.onSuccess;
      return { data: [sample], error: undefined };
    });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version, pointsLimit: 3, metric: "disk:sda" } }} />,
      {
        settings: { hideErrors: false },
      },
    );
    act(() => onSuccess([sample]));

    expect(screen.getByText("common.byterate:1000 glances.read")).toBeInTheDocument();
    expect(screen.getByText("common.byterate:500 glances.write")).toBeInTheDocument();
    expect(screen.getByText("common.byterate:1500")).toBeInTheDocument();
    expect(screen.getByTestId("chart")).toHaveTextContent(/^common\.byterate:1000$/);
  });
});
