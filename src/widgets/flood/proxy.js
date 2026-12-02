import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall } from "utils/proxy/api-helpers";
import { setCookieHeader } from "utils/proxy/cookie-jar";
import { httpProxy } from "utils/proxy/http";

const logger = createLogger("floodProxyHandler");

async function login(widget) {
  logger.debug("flood is rejecting the request, logging in.");
  const loginUrl = new URL(`${widget.url}/api/auth/authenticate`).toString();

  const loginParams = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  };

  if (widget.username && widget.password) {
    loginParams.body = JSON.stringify({
      username: widget.username,
      password: widget.password,
    });
  }

  const [status, , data] = await httpProxy(loginUrl, loginParams);
  return [status, data];
}

export default async function floodProxyHandler(req, res) {
  const { group, service, endpoint, index } = req.query;

  if (!group || !service) {
    logger.debug("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);

  if (!widget) {
    logger.debug("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const url = new URL(formatApiCall("{url}/api/{endpoint}", { endpoint, ...widget }));
  const params = { method: "GET", headers: {} };

  let [status, , data] = await httpProxy(url, params);
  if (status === 401) {
    [status, data] = await login(widget);

    if (status !== 200) {
      logger.error("HTTP %d logging in to flood.  Data: %s", status, data);
      return res.status(status).end(data);
    }

    // refresh the cookie header from the jar, otherwise the retry reuses the stale session cookie
    setCookieHeader(url, params, { overwrite: true });
    [status, , data] = await httpProxy(url, params);
  }

  if (status !== 200) {
    logger.error("HTTP %d getting data from flood.  Data: %s", status, data);
  }

  res.setHeader("Content-Type", status === 200 ? "application/json" : "text/plain; charset=utf-8");
  return res.status(status).send(data);
}
