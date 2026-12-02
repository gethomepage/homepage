import telltalednsProxyHandler from "./proxy";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: telltalednsProxyHandler,

  mappings: {
    summary: {
      endpoint: "stats/summary",
      validate: ["queries", "blocked", "blockedPercent"],
    },
  },
};

export default widget;
