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

import Component from "./gpu";

describe("widgets/glances/metrics/gpu", () => {
  it("renders a placeholder while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "gpu:gpu0" } }} />,
      {
        settings: { hideErrors: false },
      },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("finds the gpu by gpu_id and charts its samples", () => {
    const sample = { gpu_id: "nvidia0", mem: 2, proc: 40, temperature: 34 };
    let onSuccess;
    useWidgetAPI.mockImplementation((widget, endpoint, options, callbacks) => {
      onSuccess = callbacks.onSuccess;
      return { data: [sample], error: undefined };
    });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 3, metric: "gpu:nvidia0" } }} />,
      { settings: { hideErrors: false } },
    );
    act(() => onSuccess([sample]));

    expect(screen.getByTestId("chart")).toHaveTextContent(/^2$/);
  });
});
