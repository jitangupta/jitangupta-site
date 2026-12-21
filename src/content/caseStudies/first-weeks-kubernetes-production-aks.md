---
title: "First weeks of Kubernetes in production: patching, startup order and disruptions"
pageTitle: "First weeks of Kubernetes in production: patching, startup order and disruptions"
seoTitle: "AKS Node Patching, PDBs and Init Containers in Production"
description: "What broke in the first weeks after moving a multi-tenant SaaS platform to AKS, how alerts showed it, and the Kubernetes settings I added after each patching run."
seoDescription: "AKS node patching, PDBs and init containers: see what broke in the first weeks of a multi-tenant SaaS on AKS and the settings I changed to fix it."
pubDate: "2026-12-12"
heroImage: "/images/node-drain-pdb.png"
articleTag: "Kubernetes"
stats:
  - percentage: "~270 → 6–25"
    description: "Production alert messages per week: first week vs. two months in (estimated)"
  - percentage: "24h → 6h"
    description: "Node patching window"
keywords: "kubernetes, AKS, pod disruption budget, topology spread constraints, init containers, node patching, alertmanager, maintenance window"
author: "Jitan Gupta"
robots: "index, follow"
ogType: "article"
canonicalUrl: "https://jitangupta.com/case-studies/first-weeks-kubernetes-production-aks/"
---

## Summary

I moved a multi-tenant SaaS platform from VMs to AKS across multiple regions. Production found the gaps within days, and nearly all of them came from one place: nodes being patched under running workloads.

Each fix came from what the alerts showed after a patching run:

1. Narrowed the node patching window from 24 hours to 6.
2. Added an init container so services wait for the API they depend on.
3. Added a Pod Disruption Budget, a rolling update strategy and topology spread to that API.
4. Grouped the alerts inside the patching window into one report.

Production alert messages went from about 270 in the first week to between 6 and 25 a week after about two months, which is 1 to 3 a day. Message counts are estimates from replaying the Alertmanager routing over the alert history.

Each lesson below covers what happened, what I changed, and what the change does not cover.

## What I had right going in

Before go-live I had spent time on scheduling: taints and tolerations, node selectors, anti-affinity. In some clusters the observability stack runs on a tainted node, and it came through these weeks without being evicted or crowded out by app pods.

The other thing that paid off was the alerting. Each region has an observability hub that runs alert rules for every cluster in that region (the setup is in [the observability case study](/case-studies/regional-observability-hubs-aks/)). Every problem below showed up there first, with the cluster, environment and pod in the alert. Without it, these weeks would have been customer reports instead of alerts.

## Lesson 1: the platform changes your nodes on its own schedule

On AKS, Microsoft patches the nodes. A patch run cordons a node, drains its pods, updates it and moves to the next node. To the workloads that is a disruption, the same as a node failing, except it is planned.

The first patching run in production produced a flood of alerts: deployments unavailable, containers waiting, pods restarting. The window allowed patching across 24 hours, so drains could happen at any time of day.

I narrowed the window to 6 hours. The next week had no patching run, and it was quiet. That quiet week was useful: it showed the noise came from patching, not from the apps on their own.

A shorter window does not stop the disruption. It makes it predictable: if something breaks, I know when to look. The real fixes came next.

## Lesson 2: pods do not start in the order you deploy them

During a later patching run, several services failed to start. They all depend on one shared API, and when their pods came up on a fresh node, that API was not ready yet. They failed, restarted and alerted.

In a deploy, I control the order. After a node drain I don't: pods are rescheduled in whatever order the scheduler gets to them.

**What I changed.** An init container in the shared Helm chart, switched on per service with an `enable: true` value. It runs before the app container and blocks until the dependency answers:

```yaml
initContainers:
  - name: wait-for-dependency
    image: busybox:1.36
    command: ["sh", "-c", "until nc -z <dependency-service> <port>; do sleep 2; done"]
```

**What it does not cover.** An init container only runs when the pod starts. If the dependency goes down while the app is already running, the init container does nothing. Only retry logic in the app covers that.

My first idea was to catch this from the infrastructure side: a rule that watched which kinds of logs each service produced, to spot one stuck after a failed start. My director pushed back: fix the cause in the app, don't build something to watch for the symptom. That was the right call. The rule would only have told us a service was stuck. The app change stopped it getting stuck, so there was nothing left to watch for.

## Lesson 3: a patch run can take down every replica at once

In the seventh week in production, messages jumped back to about 260. Two things combined:

- The shared API had no Pod Disruption Budget. Nothing stopped a drain from evicting its replicas together, so for a while none were running, and every service that depends on it failed.
- One per-tenant worker was in a crash loop over tenant data the app did not handle, so its pods never became Ready.

**What I changed.** Three settings, each for a different source of disruption:

| Setting | Guards against |
|---|---|
| Topology spread: `maxSkew: 1` on `kubernetes.io/hostname`, `whenUnsatisfiable: ScheduleAnyway` | Replicas sitting on the same node |
| Pod Disruption Budget: `maxUnavailable: 1`, `unhealthyPodEvictionPolicy: AlwaysAllow`, 2 or more replicas | A node drain evicting every replica at once |
| Rolling update: `maxSurge: 1`, `maxUnavailable: 0` | My own deploys dropping below the replica count |

![Node drain with a Pod Disruption Budget: replica 1 is evicted from Node A and restarts on Node C, while replica 2 on Node B cannot be evicted until the new replica is Ready](/images/node-drain-pdb.png)

Disruption comes from two directions: the platform (patching and drains) and me (deploys). The PDB handles the first, the rolling update handles the second, and the topology spread makes sure there is another node to fall back on.

**Why `AlwaysAllow`.** By default, Kubernetes evicts a pod that is not Ready only while the budget is still met. Once crash-looping pods have used up the budget, even the broken pods cannot be evicted, and a node drain stalls behind them. With `AlwaysAllow`, pods that are not Ready can always be evicted, so a broken pod never holds up patching. The crash-looping worker is why that line is there.

**Why `ScheduleAnyway`.** Some node pools are small. With `DoNotSchedule`, a replica that cannot be spread stays Pending. I would rather have two replicas on one node than one replica running. The cost is that the spread is a preference, not a guarantee.

**What it does not cover.** Topology spread applies only when a pod is scheduled. After a patching run moves pods around, Kubernetes does not move them back, so replicas can end up sharing a node until something reschedules them. A descheduler would fix that. I have not added one.

Nor do these settings fix a broken pod. `AlwaysAllow` stops a crash-looping worker from blocking a drain, but the crash itself has to be fixed in the application.

## Lesson 4: stop alerting on what you expect

With the PDB in place, patching runs still produced alerts, but far fewer. These were expected: a pod being moved shows up as briefly unavailable.

So I added a maintenance window to the alerting, per cluster. Alerts that fire inside the patching window do not go out one by one. They are held back, and one report goes out for the window. If an alert type only ever fires inside the window, it is patching behaviour, not a problem. Outside the window, alerts go out as normal.

Over the period, about 160 alerts that fired inside the window were held back instead of sent, and a weekly maintenance report went out instead.

An alert people learn to ignore is worse than no alert. A known, scheduled disruption deserves a summary, not a page.

## Lesson 5: size storage by tenants, not by clusters

Early on, persistent volumes in some observability hubs filled up, and Mimir and Loki pods crashed. Only some regions were hit: the ones with far more tenants. I had sized the hubs about the same, but log volume follows tenants, not cluster count.

I fixed it by dropping health-check logs at the source and increasing the volume sizes. The details are in [the observability case study](/case-studies/regional-observability-hubs-aks/).

## Why a pod does not come back

After these weeks I can answer a question I had not thought through before: why would an evicted pod not restart? It is almost always one of these:

- **A taint without a toleration.** The only nodes with room are tainted, and the pod does not tolerate the taint.
- **A node selector or node affinity.** The pod asks for a label that no available node has.
- **Anti-affinity.** The rule forbids placing it next to pods that are already on every free node.
- **Resource requests.** No node has enough unrequested CPU or memory left.
- **A Pod Disruption Budget.** Here the old pod is not removed at all, because evicting it would break the budget. The drain waits.

The first four leave the new pod Pending, and `kubectl describe pod` shows the reason under Events as `FailedScheduling`. The last one shows up on the drain, not on the pod.

## What I'd change

- **Put the defaults in the shared chart before go-live.** A PDB, a rolling update strategy and topology spread belong on every service with more than one replica, from day one, not after a spike.
- **Read the patching schedule before the first run.** Set the maintenance window and the window report before production, not after the first flood.
- **Map dependencies before go-live.** Knowing which services depend on the shared API would have put the init container and the PDB in place from the start.
- **Handle bad tenant data in the app.** One tenant's missing data should be logged and skipped, not crash the worker.

## Stack

AKS, Helm, Pod Disruption Budgets, topology spread constraints, init containers (busybox), Prometheus Agent Mode, Grafana Mimir, Grafana Loki, Alertmanager.
