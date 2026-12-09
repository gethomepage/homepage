import { asJson } from "utils/proxy/api-helpers";
import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

// Glances 5 wraps list endpoints in { data: [...] }
function unwrapData(data) {
  const json = asJson(data);
  return json?.data ?? json;
}

const widget = {
  api: "{url}/api/{endpoint}",
  proxyHandler: (req, res) => credentialedProxyHandler(req, res, unwrapData),
  allowedEndpoints: /^\d+\/(quicklook|diskio|cpu|fs|gpu|system|mem|network|processlist|sensors|containers)$/,
};

export default widget;
