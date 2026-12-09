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

import Component from "./gpu";

const receiveResponse = (payload) => act(() => swr.onSuccess(payload));
const chartPoints = () => JSON.parse(screen.getAllByTestId("chart").at(-1).textContent);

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

  const v5 = {
    _key: "gpu_id",
    data: [{ gpu_id: "nvidia0", name: "NVIDIA GeForce RTX 3090", mem: 49.2, proc: 100, temperature: 69 }],
  };

  it("renders a glances v5 gpu from the data envelope", () => {
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "gpu:nvidia0" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getByText("NVIDIA GeForce RTX 3090")).toBeInTheDocument();
    expect(screen.getByText(/69\s*° C/)).toBeInTheDocument();
  });

  it("renders a placeholder for an unknown gpu id", () => {
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "gpu:nvidia1" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("records mem / proc as chart points via onSuccess and ignores errors or unknown ids", () => {
    useWidgetAPI.mockReturnValue({ data: v5, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: true, version: 5, pointsLimit: 2, metric: "gpu:nvidia0" } }} />,
      { settings: { hideErrors: false } },
    );
    receiveResponse({ error: "boom" });
    receiveResponse({ _key: "gpu_id", data: [{ gpu_id: "nvidia1", mem: 1, proc: 1 }] });
    expect(chartPoints()).toEqual([
      { a: 0, b: 0 },
      { a: 0, b: 0 },
    ]);

    receiveResponse(v5);
    expect(chartPoints().at(-1)).toEqual({ a: 49.2, b: 100 });
  });
});
