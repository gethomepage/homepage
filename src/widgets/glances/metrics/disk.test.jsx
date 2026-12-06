// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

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
});
