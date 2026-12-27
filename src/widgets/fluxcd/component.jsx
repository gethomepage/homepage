import Block from "components/services/widget/block";
import Container from "components/services/widget/container";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["kustomizations", "helmreleases", "ready", "notReady"];

// A resource is suspended when spec.suspended is true. Suspended resources are
// excluded from ready/notReady so each resource is counted in one bucket only.
function isSuspended(item) {
  return item.spec?.suspended === true;
}

function isReady(item) {
  const readyCondition = item.status?.conditions?.find((c) => c.type === "Ready");
  return readyCondition?.status === "True";
}

export default function Component({ service: configuredService }) {
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;

  const { data: kustomizationsData, error: kustomizationsError } = useWidgetAPI(widget, "kustomizations");
  const { data: helmreleasesData, error: helmreleasesError } = useWidgetAPI(widget, "helmreleases");

  const error = kustomizationsError ?? helmreleasesError;

  if (error) {
    return <Container service={service} error={error} />;
  }

  const loaded = kustomizationsData && helmreleasesData;
  const items = [...(kustomizationsData?.items ?? []), ...(helmreleasesData?.items ?? [])];

  const counts = {
    kustomizations: kustomizationsData?.items?.length,
    helmreleases: helmreleasesData?.items?.length,
    ready: items.filter((item) => !isSuspended(item) && isReady(item)).length,
    notReady: items.filter((item) => !isSuspended(item) && !isReady(item)).length,
    suspended: items.filter((item) => isSuspended(item)).length,
  };

  return (
    <Container service={service}>
      {widget.fields.map((field) => (
        <Block label={`fluxcd.${field}`} key={field} value={loaded ? counts[field] : undefined} />
      ))}
    </Container>
  );
}
