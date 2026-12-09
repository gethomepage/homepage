// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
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

  it("labels disk throughput as a byte rate", () => {
    useWidgetAPI.mockReturnValue({ data: [{ disk_name: "sda", read_bytes: 0, write_bytes: 0 }], error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 5, pointsLimit: 3, metric: "disk:sda" } }} />,
      { settings: { hideErrors: false } },
    );
    expect(screen.getAllByText(/common\.byterate:0/)).toHaveLength(3);
    expect(screen.queryByText(/common\.bitrate/)).toBeNull();
  });
});
