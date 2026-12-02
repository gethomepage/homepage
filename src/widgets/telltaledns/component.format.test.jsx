// @vitest-environment jsdom

// The percentage branch is invisible in a rendered assertion: in this test
// environment `common.number` and `common.percent` both stringify 16.8 as
// "16.8", so a component that formatted every field as a number would still
// pass the render tests. Spy on the translation keys instead.
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI, t } = vi.hoisted(() => ({
  useWidgetAPI: vi.fn(),
  t: vi.fn((key, opts) => `${key}:${opts?.value}`),
}));

vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ t }) }));

import Component from "./component";

describe("widgets/telltaledns/component formatting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formats percentages with common.percent and counts with common.number", () => {
    useWidgetAPI.mockReturnValue({
      data: { queries: 166217, blocked: 28299, blockedPercent: 16.8, cacheHitPercent: 31.2 },
      error: undefined,
    });

    const service = {
      widget: { type: "telltaledns", fields: ["queries", "blocked", "blockedPercent", "cacheHitPercent"] },
    };
    renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(t).toHaveBeenCalledWith("common.number", { value: 166217 });
    expect(t).toHaveBeenCalledWith("common.number", { value: 28299 });
    expect(t).toHaveBeenCalledWith("common.percent", { value: 16.8 });
    expect(t).toHaveBeenCalledWith("common.percent", { value: 31.2 });
  });
});
