import { describe, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("fluxcd widget config", () => {
  it("exports valid widget config", () => {
    expectWidgetConfigShape(widget);
  });
});
