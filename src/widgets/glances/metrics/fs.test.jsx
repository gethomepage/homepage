// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

import Component from "./fs";

describe("widgets/glances/metrics/fs", () => {
  it("renders a placeholder while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    renderWithProviders(
      <Component service={{ widget: { chart: false, version: 3, pointsLimit: 3, metric: "fs:/mnt" } }} />,
      {
        settings: { hideErrors: false },
      },
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("finds the filesystem in a glances v5 data envelope", () => {
    useWidgetAPI.mockReturnValue({
      data: { _key: "mnt_point", data: [{ mnt_point: "/mnt", size: 1000, free: 400, used: 600, percent: 60 }] },
      error: undefined,
    });
    renderWithProviders(<Component service={{ widget: { chart: false, version: 5, metric: "fs:/mnt" } }} />, {
      settings: { hideErrors: false },
    });
    expect(screen.queryByText("-")).not.toBeInTheDocument();
    expect(screen.getByText(/^400 resources\.free$/)).toBeInTheDocument();
  });
});
