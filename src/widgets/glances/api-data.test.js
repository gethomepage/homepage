import { describe, expect, it } from "vitest";

import { findItem, formatUptime, getItems, perSecond } from "./api-data";

describe("widgets/glances/api-data", () => {
  it("getItems handles v4 arrays, v5 envelopes and unexpected shapes", () => {
    expect(getItems([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(getItems({ _key: "mnt_point", data: [{ a: 1 }] })).toEqual([{ a: 1 }]);
    expect(getItems(undefined)).toEqual([]);
    expect(getItems({ error: "x" })).toEqual([]);
  });

  it("findItem uses the per-item key (v4), the top-level _key (v5) or an explicit field", () => {
    const v4 = [
      { key: "interface_name", interface_name: "lo" },
      { key: "interface_name", interface_name: "eth0" },
    ];
    expect(findItem(v4, "eth0")).toBe(v4[1]);

    const v5 = { _key: "mnt_point", data: [{ mnt_point: "/" }, { mnt_point: "/mnt" }] };
    expect(findItem(v5, "/mnt")).toBe(v5.data[1]);

    const gpus = { _key: "gpu_id", data: [{ gpu_id: 0 }] };
    expect(findItem(gpus, "0")).toBe(gpus.data[0]);

    const disks = { data: [{ disk_name: "sda" }] };
    expect(findItem(disks, "sda", "disk_name")).toBe(disks.data[0]);
    expect(findItem(disks, "sdb", "disk_name")).toBeUndefined();
  });

  it("perSecond divides v3/v4 deltas and passes v5 rates through", () => {
    expect(perSecond({ bytes_recv: 200, time_since_update: 2 }, "bytes_recv", 4)).toBe(100);
    expect(perSecond({ bytes_recv: 200, time_since_update: 2 }, "bytes_recv", 5)).toBe(200);
    expect(perSecond({ bytes_recv: 200 }, "bytes_recv", 4)).toBe(0);
    expect(perSecond({}, "bytes_recv", 5)).toBe(0);
  });

  it("formatUptime keeps v3/v4 strings and formats v5 seconds the same way", () => {
    expect(formatUptime("3 days, 4:05:06")).toBe("3 days, 4:05:06");
    expect(formatUptime({ seconds: 3 * 86400 + 4 * 3600 + 5 * 60 + 6 })).toBe("3 days, 4:05:06");
    expect(formatUptime({ seconds: 3661 })).toBe("1:01:01");
    expect(formatUptime(3661)).toBe("1:01:01");
    expect(formatUptime({ seconds: Number.NaN })).toBeUndefined();
    expect(formatUptime(undefined)).toBeUndefined();
  });
});
