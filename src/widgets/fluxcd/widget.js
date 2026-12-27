import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: credentialedProxyHandler,

  mappings: {
    kustomizations: {
      endpoint: "apis/kustomize.toolkit.fluxcd.io/v1/kustomizations",
      validate: ["items"],
    },
    helmreleases: {
      endpoint: "apis/helm.toolkit.fluxcd.io/v2/helmreleases",
      validate: ["items"],
    },
  },
};

export default widget;
