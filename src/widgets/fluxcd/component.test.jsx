// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));

vi.mock("utils/proxy/use-widget-api", () => ({
  default: useWidgetAPI,
}));

import Component from "./component";

const kustomization = (ready, suspended = false) => ({
  spec: { suspended },
  status: { conditions: [{ type: "Ready", status: ready ? "True" : "False" }] },
});

describe("widgets/fluxcd/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("defaults and truncates widget.fields to 4 and renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const service = {
      widget: { type: "fluxcd", fields: ["kustomizations", "helmreleases", "ready", "notReady", "extra"] },
    };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(service.widget.fields).toEqual(["kustomizations", "helmreleases", "ready", "notReady", "extra"]);
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expect(screen.getByText("fluxcd.kustomizations")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.helmreleases")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.ready")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.notReady")).toBeInTheDocument();
  });

  it("uses default fields when none are configured", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const service = { widget: { type: "fluxcd" } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expect(screen.getByText("fluxcd.kustomizations")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.helmreleases")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.ready")).toBeInTheDocument();
    expect(screen.getByText("fluxcd.notReady")).toBeInTheDocument();
  });

  it("counts kustomizations and helmreleases, splitting ready, not ready and suspended", () => {
    useWidgetAPI.mockImplementation((_widget, endpoint) => {
      if (endpoint === "kustomizations") {
        return {
          data: { items: [kustomization(true), kustomization(false), kustomization(true, true)] },
          error: undefined,
        };
      }
      return {
        data: {
          items: [
            { spec: {}, status: { conditions: [{ type: "Ready", status: "True" }] } },
            { spec: {}, status: { conditions: [] } },
          ],
        },
        error: undefined,
      };
    });

    const service = { widget: { type: "fluxcd", fields: ["kustomizations", "helmreleases", "ready", "suspended"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expectBlockValue(container, "fluxcd.kustomizations", 3);
    expectBlockValue(container, "fluxcd.helmreleases", 2);
    expectBlockValue(container, "fluxcd.ready", 2);
    expectBlockValue(container, "fluxcd.suspended", 1);
  });

  it("counts not-ready resources and excludes suspended ones", () => {
    useWidgetAPI.mockImplementation((_widget, endpoint) => {
      if (endpoint === "kustomizations") {
        return { data: { items: [kustomization(false), kustomization(false, true)] }, error: undefined };
      }
      return { data: { items: [] }, error: undefined };
    });

    const service = { widget: { type: "fluxcd", fields: ["notReady", "suspended"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expectBlockValue(container, "fluxcd.notReady", 1);
    expectBlockValue(container, "fluxcd.suspended", 1);
  });

  it("renders an error when either request fails", () => {
    useWidgetAPI.mockImplementation((_widget, endpoint) =>
      endpoint === "helmreleases"
        ? { data: undefined, error: new Error("forbidden") }
        : { data: { items: [] }, error: undefined },
    );

    const service = { widget: { type: "fluxcd" } };
    renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(screen.getByText(/forbidden/)).toBeInTheDocument();
  });
});
