export function getItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function findItem(payload, value, field) {
  return getItems(payload).find((item) => {
    const key = field ?? payload?._key ?? item.key;
    return key !== undefined && item[key] !== undefined && String(item[key]) === String(value);
  });
}

export function perSecond(item, field, apiVersion) {
  const value = item?.[field];
  if (typeof value !== "number") return 0;
  if (apiVersion === 5) return value;
  return item.time_since_update ? value / item.time_since_update : 0;
}

export function formatUptime(uptime) {
  if (typeof uptime === "string") return uptime;
  const total = typeof uptime === "number" ? uptime : uptime?.seconds;
  if (typeof total !== "number" || !Number.isFinite(total)) return undefined;

  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = Math.floor(total % 60);
  const pad = (n) => String(n).padStart(2, "0");
  const clock = `${hours}:${pad(minutes)}:${pad(seconds)}`;

  return days > 0 ? `${days} days, ${clock}` : clock;
}
