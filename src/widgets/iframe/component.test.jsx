// @vitest-environment jsdom

import { act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

import Component from "./component";

describe("widgets/iframe/component", () => {
  it("keeps one refresh timer and clears it when disabled or unmounted", ({ onTestFinished }) => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    onTestFinished(() => vi.useRealTimers());
    const frame = (refreshInterval) => (
      <Component service={{ widget: { name: "desk", src: "about:blank", refreshInterval } }} />
    );
    const { container, rerender, unmount } = renderWithProviders(frame(5000));
    const first = container.querySelector("iframe");

    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector("iframe")).not.toBe(first);
    expect(vi.getTimerCount()).toBe(1);

    rerender(frame());
    expect(vi.getTimerCount()).toBe(0);
    rerender(frame(2000));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("renders an iframe with the configured src/title and classes", () => {
    const service = {
      widget: {
        type: "iframe",
        name: "My Frame",
        src: "http://example.test",
        classes: "h-10 w-10",
        allowScrolling: "no",
      },
    };

    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    const iframe = container.querySelector("iframe");
    expect(iframe).toBeTruthy();
    expect(iframe.getAttribute("src")).toBe("http://example.test");
    expect(iframe.getAttribute("title")).toBe("My Frame");
    expect(iframe.getAttribute("name")).toBe("My Frame");
    expect(iframe.getAttribute("scrolling")).toBe("no");
    expect(iframe.className).toContain("h-10 w-10");
  });
});
