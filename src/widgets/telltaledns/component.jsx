import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

export const telltalednsDefaultFields = ["queries", "blocked", "blockedPercent", "servfail"];

const countFields = ["queries", "blocked", "cached", "forwarded", "nxdomain", "servfail", "activeClients"];
const percentFields = ["blockedPercent", "cacheHitPercent"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();

  const service = withWidgetFields(configuredService, telltalednsDefaultFields);
  const { widget } = service;

  const { data, error } = useWidgetAPI(widget, "summary");

  if (error) {
    return <Container service={service} error={error} />;
  }

  if (!data) {
    return (
      <Container service={service}>
        {widget.fields.map((field) => (
          <Block key={field} label={`telltaledns.${field}`} />
        ))}
      </Container>
    );
  }

  // Telltale reports percentages as numbers already multiplied by 100
  // (`blockedPercent: 16.8`), which is what `common.percent` expects.
  function format(field) {
    const value = data[field];
    if (value === undefined || value === null) {
      return "-";
    }
    if (percentFields.includes(field)) {
      return t("common.percent", { value });
    }
    if (countFields.includes(field)) {
      return t("common.number", { value });
    }
    return `${value}`;
  }

  return (
    <Container service={service}>
      {widget.fields.map((field) => (
        <Block key={field} label={`telltaledns.${field}`} value={format(field)} />
      ))}
    </Container>
  );
}
