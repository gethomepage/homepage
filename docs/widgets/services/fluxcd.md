---
title: FluxCD
description: FluxCD Widget Configuration
---

Learn more about [Flux](https://fluxcd.io/). The widget reads `Kustomization` and `HelmRelease` resources from the Kubernetes API, across all namespaces. Flux has no HTTP API of its own, and the `flux-operator` web UI does not serve these resources, so the widget talks to the Kubernetes API server.

Allowed fields (limited to max of 4): `["kustomizations", "helmreleases", "ready", "notReady", "suspended"]`

Default fields: `["kustomizations", "helmreleases", "ready", "notReady"]`

```yaml
widget:
  type: fluxcd
  url: https://kubernetes.default.svc.cluster.local
  key: "{{HOMEPAGE_VAR_FLUXCD_KEY}}"
```

- `url` is the Kubernetes API server. When Homepage runs inside the cluster, use the in-cluster name `https://kubernetes.default.svc.cluster.local`. Outside the cluster, use your API server URL, for example `https://kubernetes.host.or.ip:6443`.
- `key` is a bearer token for a ServiceAccount with read-only access to Flux resources. Pass it through an environment variable, as shown in [Setting the key](#setting-the-key), rather than writing it into `services.yaml`.

`kustomizations` and `helmreleases` are the total counts. `ready` and `notReady` count resources by their `Ready` condition across both types, and `suspended` counts resources with `spec.suspended: true`. Suspended resources are not included in `ready` or `notReady`.

## Creating a read-only token

The steps below assume Homepage runs in the `homepage` namespace. Adjust the namespace if yours differs.

Create a ServiceAccount, and grant it read access to the two Flux resource types:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: homepage-fluxcd
  namespace: homepage
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: homepage-fluxcd-read
rules:
  - apiGroups: ["kustomize.toolkit.fluxcd.io"]
    resources: ["kustomizations"]
    verbs: ["get", "list"]
  - apiGroups: ["helm.toolkit.fluxcd.io"]
    resources: ["helmreleases"]
    verbs: ["get", "list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: homepage-fluxcd-read
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: homepage-fluxcd-read
subjects:
  - kind: ServiceAccount
    name: homepage-fluxcd
    namespace: homepage
```

Check the permissions before you continue:

```bash
kubectl auth can-i list kustomizations.kustomize.toolkit.fluxcd.io -A --as=system:serviceaccount:homepage:homepage-fluxcd
kubectl auth can-i list helmreleases.helm.toolkit.fluxcd.io -A --as=system:serviceaccount:homepage:homepage-fluxcd
kubectl auth can-i delete kustomizations.kustomize.toolkit.fluxcd.io -A --as=system:serviceaccount:homepage:homepage-fluxcd
```

The first two should print `yes`, and the last should print `no`.

## Setting the key

There are two ways to store the token. Both load it into the Homepage container as `HOMEPAGE_VAR_FLUXCD_KEY`, and both keep it out of `services.yaml`.

### Option 1: short-lived token (recommended)

Create a token with a fixed lifetime and store it in a Secret, without putting it on the command line:

```bash
kubectl -n homepage create token homepage-fluxcd --duration=24h \
  | kubectl -n homepage create secret generic homepage-fluxcd \
      --from-file=FLUXCD_KEY=/dev/stdin
```

Load the Secret into the Homepage container:

```bash
kubectl -n homepage set env deploy/homepage --from=secret/homepage-fluxcd \
  --keys=FLUXCD_KEY --prefix=HOMEPAGE_VAR_
```

The token expires after the duration you set. Your cluster may cap the maximum duration. When it expires, the widget shows errors until you repeat the first command and restart Homepage. To rotate, delete the Secret and create it again.

### Option 2: long-lived token

Kubernetes does not issue non-expiring tokens by default. You can request one by creating a Secret of type `kubernetes.io/service-account-token` that is bound to the ServiceAccount. The cluster then fills it with a token that does not expire:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: homepage-fluxcd-token
  namespace: homepage
  annotations:
    kubernetes.io/service-account.name: homepage-fluxcd
type: kubernetes.io/service-account-token
```

Map the token into the Homepage container in the deployment's `env` section:

```yaml
env:
  - name: HOMEPAGE_VAR_FLUXCD_KEY
    valueFrom:
      secretKeyRef:
        name: homepage-fluxcd-token
        key: token
```

Trade-offs:

- **No renewal.** The token keeps working until you delete the Secret, so the widget does not break on a schedule.
- **Less secure.** Anyone who can read the Secret can use the token. The ServiceAccount only has `get` and `list` on Flux resources, so the exposure is limited to reading them.
- **Revoke by deleting the Secret.** Deleting it invalidates the token. Create the Secret again to issue a new one.

Use Option 2 only if the rotation burden of Option 1 is a problem, and keep the Secret's access restricted to the `homepage` namespace.

## Requirements

- The widget reads `HelmRelease` through the `helm.toolkit.fluxcd.io/v2` API. Clusters that only serve `v2beta2` will return an error. Check with `kubectl api-resources --api-group=helm.toolkit.fluxcd.io`.
- Homepage does not verify the API server's TLS certificate for widget requests, so a private CA (for example, a Talos cluster's CA) does not need to be installed in the Homepage container.
