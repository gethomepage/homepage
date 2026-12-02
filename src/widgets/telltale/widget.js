import telltaleProxyHandler from "./proxy";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: telltaleProxyHandler,

  mappings: {
    summary: {
      endpoint: "stats/summary",
      validate: ["queries", "blocked", "blockedPercent"],
    },
  },
};

export default widget;
