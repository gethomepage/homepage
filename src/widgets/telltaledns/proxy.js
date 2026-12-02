import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall, sanitizeErrorURL } from "utils/proxy/api-helpers";
import { httpProxy } from "utils/proxy/http";
import validateWidgetData from "utils/proxy/validate-widget-data";
import widgets from "widgets/widgets";

const proxyName = "telltalednsProxyHandler";
const logger = createLogger(proxyName);

// Telltale's API takes an explicit `from`/`to` range and silently ignores a
// `window=` parameter, so the range is computed here from the widget's
// `range` option instead of being forwarded as-is.
export const telltalednsRanges = {
  "1h": 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};
const defaultRange = "24h";

export default async function telltalednsProxyHandler(req, res) {
  const { group, service, index, endpoint } = req.query;

  if (!group || !service) {
    logger.error("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);
  const definition = widgets.telltaledns;

  if (!widget || widget.type !== "telltaledns" || !widget.url) {
    logger.error("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid widget configuration" });
  }

  if (!widget.key) {
    logger.error("No API token configured for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: { message: "Missing API token (key)" } });
  }

  const mapping = Object.values(definition.mappings).find((m) => m.endpoint === endpoint);
  if (!mapping) {
    logger.error("Unsupported service endpoint: %s", endpoint);
    return res.status(403).json({ error: "Unsupported service endpoint" });
  }

  const rangeMs = telltalednsRanges[widget.range] ?? telltalednsRanges[defaultRange];
  const from = new Date(Date.now() - rangeMs).toISOString();
  const url = `${formatApiCall(definition.api, { url: widget.url, endpoint: mapping.endpoint })}?from=${encodeURIComponent(
    from,
  )}`;

  const headers = {
    Accept: "application/json",
    ...(widget.headers ?? {}),
    // Agent tokens are read-only and identify the whole cluster, so either
    // node's token answers for both nodes' numbers.
    Authorization: `Bearer ${widget.key}`,
  };

  const [status, , data] = await httpProxy(url, { headers });
  const body = Buffer.isBuffer(data) ? data.toString() : data;

  if (status === 401 || status === 403) {
    logger.error("Telltale rejected the API token for '%s' (HTTP %d)", service, status);
    return res.status(401).json({
      error: { message: "Telltale rejected the API token", url: sanitizeErrorURL(url), data: body },
    });
  }

  if (status !== 200) {
    logger.error("Error calling Telltale API: %d. Data: %s", status, body);
    return res.status(502).json({
      error: { message: `Telltale answered HTTP ${status}`, url: sanitizeErrorURL(url), data: body },
    });
  }

  if (!validateWidgetData(widget, mapping.endpoint, data)) {
    return res.status(200).json({
      error: { message: "Invalid data", url: sanitizeErrorURL(url), data: body },
    });
  }

  res.setHeader("Content-Type", "application/json");
  return res.status(200).send(data);
}
