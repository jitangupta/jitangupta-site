---
title: "Regional observability hubs on AKS: the decisions and how they held up"
pageTitle: "Regional observability hubs on AKS: the decisions and how they held up"
seoTitle: "Multi-Region Observability on AKS with Mimir and Loki"
description: "How I built centralized logs, metrics and alerts across multiple regions under data residency rules, why each piece is where it is, and what I would change."
pubDate: "2026-12-11"
heroImage: "/images/hub-and-spoke-separate-clusters.png"
articleTag: "Observability"
stats:
  - percentage: "90%+"
    description: "Drop in weekly production alert messages since launch (estimated)"
  - percentage: "30d"
    description: "Retention for logs and metrics"
keywords: "kubernetes observability, AKS, grafana mimir, loki, prometheus agent mode, fluent bit, data residency, hub and spoke, alertmanager"
author: "Jitan Gupta"
robots: "index, follow"
ogType: "article"
canonicalUrl: "https://jitangupta.com/case-studies/regional-observability-hubs-aks/"
---

## Summary

A multi-tenant SaaS platform runs on AKS in multiple regions, with a staging and a production environment in most of them. Each region's data has to stay in that region. Before this work, there was no single place per region to see logs, metrics and alerts across clusters.

I built a hub-and-spoke observability setup on open source tools: Prometheus in Agent Mode and Fluent Bit on every cluster, Mimir and Loki in a regional hub, one Grafana per region, and Alertmanager sending to Teams, Slack and email. It ran on lower environments and staging first, then went live in production in 2026, and I spent the following weeks tuning alerts.

Weekly production alert messages are down by more than 90% since launch week.

This write-up is about the decisions: what the options were, what I picked, why, and whether it was the right call.

## The situation

- **Data residency.** Telemetry from a region stays in that region. This one rule shaped the whole design.
- **Not tied to Azure.** The platform runs on Azure, and anything I built had to be able to move to another cloud.
- **Private only.** Nothing in the observability path is exposed publicly. Access is through VPN.
- **Mixed workloads.** Early on we planned to move everything, Windows services included, into Kubernetes. For compatibility reasons, we kept the Windows IIS services on VMs and moved the rest to Linux-based AKS. This setup covers the Kubernetes side.
- **Regions are not all the same shape.** Some regions have several clusters per environment, some have one staging and one production cluster, and some have production only.

## Decision 1: open source over Azure-native or hybrid

**Options.** Fully Azure-native (Azure Monitor, Log Analytics, managed Prometheus), a hybrid, or a fully open source stack.

**What I picked.** Open source: Prometheus, Fluent Bit, Mimir, Loki, Grafana.

**Why.** Two reasons.

First, cost. With the Azure-native option you pay for ingestion, storage and data movement, so the bill grows with every extra GB of logs. With the open source stack, the main variable cost is object storage, which is cheap. When log volume spikes, the open source bill barely moves. When I estimated it at our log volume, the open source stack came out more than ten times cheaper than Azure Monitor's Analytics Logs at list price.

Second, portability. Mimir and Loki write to object storage. On Azure that's Blob Storage; on AWS it would be S3, and on GCP, GCS. Moving clouds changes the storage config, not the architecture.

**Did it hold up?** Yes. One thing I'd say plainly: open source is not free. You pay for the hub compute running all day, for network transfer between VNets (small here, because hubs and spokes are in the same region), and for your own time running it. For us it still came out ahead, because log volume is the part that grows, and that's exactly the part that got cheaper.

## Decision 2: a hub in every region, not one global hub

**Options.**

1. One global hub for everything.
2. A full monitoring stack inside every cluster.
3. One hub per region, with every cluster in that region sending to it.

**What I picked.** Option 3.

**Why.** Option 1 breaks data residency, so it was never really on the table. Option 2 means running and upgrading Mimir and Loki in every cluster, and you still don't get one view of a region. A regional hub gives one place to query per region, keeps data inside its boundary, and keeps the spokes light.

Each hub gets its own private IP. Spokes reach their hub over VNet peering. A Git repo holds the configuration per region and environment, and that config decides which spokes send to which hub.

**Did it hold up?** Yes. With residency as a hard rule, this was the only design that gave a single view per region without breaking it.

## Decision 3: where the hub runs depends on the region's shape

A dedicated hub cluster in every region would have been the cleanest design on paper. It would also mean running a whole cluster just for observability in regions that have one cluster per environment. So I used a simple rule:

| Region shape | Where the hub runs |
|---|---|
| More than one cluster per environment | A dedicated hub cluster |
| One staging and one production cluster | A dedicated node in the staging cluster |
| Production only, no staging | A dedicated node in the production cluster |

**Separate hub cluster.** Spokes send metrics and logs across to the hub in the same region.

![Hub and spoke in separate clusters: Fluent Bit and Prometheus Agent on the spoke send to Loki and Mimir in a regional hub cluster, which alerts through Alertmanager](/images/hub-and-spoke-separate-clusters.png)

**Hub inside an existing cluster.** The hub components sit on a dedicated observability node, and the rest of the cluster acts as a spoke.

![Hub and spoke in one cluster: worker and system nodes send logs and metrics to Loki and Mimir on a dedicated observability node](/images/hub-and-spoke-same-cluster.png)

In both layouts, staging and production telemetry from a region go to the same hub, separated by labels.

**Did it hold up?** Mostly. The part I'd call out is that in the regions with one cluster per environment, production telemetry lands in a hub that lives in the staging cluster. I accepted that on purpose: a whole cluster for one environment's observability wasn't worth the cost. The trade-off is real, though. Staging is where things break and get upgraded first, and now production visibility for that region depends on it.

## Decision 4: keeping the hub alive when a node dies

Mimir and Loki are stateful. If the node they run on dies, you lose ingestion until they come back, unless something else can take the traffic.

**In a dedicated hub cluster,** I spread the hub across three nodes: one for Loki, one for Mimir, and a third that runs at least one Mimir and one Loki replica. Grafana sits on one of the first two. Mimir and Loki both use a hash ring, so if a node dies, another member of the ring keeps serving reads and writes.

**In a shared cluster,** the observability node is tainted so that app pods don't land on it, and the observability pods carry anti-affinity rules so their replicas don't all pile onto one node.

**When the whole hub goes down.** Spokes are watched: a spoke that goes quiet raises an alert. But a hub's rulers and Alertmanager go down with it, so it can't report its own failure. I use a heartbeat for this: the production hub's Alertmanager sends an always-firing alert to an external heartbeat monitor, and if the heartbeat stops, the monitor alerts. It's push-based, because the hubs are private and an outside checker can't reach in.

**Did it hold up?** Yes for node loss. A full hub outage isn't something the cluster can ride out, so the heartbeat is there to make sure someone hears about it.

## Decision 5: Prometheus Agent Mode and Fluent Bit on the spokes

**Metrics.** Full Prometheus on every spoke means local storage, local queries and local rules in every cluster. In Agent Mode, Prometheus only scrapes and forwards over remote_write, keeping a small buffer on disk. The Prometheus Operator manages it, and it picks up app metrics through ServiceMonitors, plus Node Exporter, kubelet/cAdvisor and kube-state-metrics. Spokes stay light, and the hub is the one place to query.

**Logs.** Fluent Bit runs on every node and ships container logs to Loki. When I chose it, Fluent Bit was the more proven log shipper, and I'd tried Grafana Alloy for some Windows log collection.

**Did it hold up?** It works, and I'm not changing it now. But looking back, Alloy would have been the better choice. Alloy handles both metrics and logs, so a single agent could have replaced both Prometheus Agent Mode and Fluent Bit on every spoke. It's also where Grafana is putting its effort: Promtail reached end of life in March 2026 and new development goes into Alloy. Two agents per cluster is more to configure and upgrade than one.

## Decision 6: Mimir and Loki as the store

**Mimir for metrics.** I'll be honest: I didn't run a formal comparison with Thanos. Looking back, the choice holds up:

- Thanos was designed around full Prometheus servers, with a sidecar that uploads blocks from each one. I'd already chosen Agent Mode, which has no local storage, so that model didn't fit. Thanos does have a Receive component for remote_write, but Mimir is built around push from the start.
- Mimir and Loki share the same architecture: distributor, ingester, querier, compactor and ruler, all writing to object storage. One mental model and similar config cover both.
- Mimir has multi-tenancy built in, which leaves room to separate environments properly later.

Thanos is a solid choice, especially for teams that already run full Prometheus everywhere. It just wasn't the natural fit for this design.

**Loki for logs.** An ELK stack would have worked. Azure Log Analytics would have tied us to Azure and to ingestion-based pricing. Loki indexes labels instead of full text, writes to object storage, and fits next to Mimir and Grafana with no extra glue.

**Retention** is 30 days for both logs and metrics, stored in Azure Blob Storage.

## Decision 7: one Grafana per region, and a way to move between them

Because of data residency, each region has its own Grafana, querying only its own hub. That works for compliance but is painful for people: several Grafana instances means several URLs to remember.

So I added a custom control on the dashboards: a dropdown that lists every regional Grafana and switches between them. It's navigation only. No data crosses regions; you just land in the other region's Grafana.

**Did it hold up?** Yes. It's small, but it's the piece people actually notice day to day.

## Decision 8: what to alert on, and how I cut the noise

The Mimir and Loki rulers evaluate alert rules in each hub and send to Alertmanager, which routes to Teams, Slack and email. I started with a small set:

- A cluster or service that stops sending logs. A spoke going quiet is often the first sign something is wrong with it.
- Services that aren't running.
- Pods that keep restarting.

Every alert carries the cluster, environment and pod in its body, so whoever gets it knows where to look without opening Grafana first.

The lower-environment hub has alerting turned off on purpose. Alerts there would train people to ignore alerts everywhere.

**After go-live,** I fixed one source of noise per week:

1. **The first node patching run produced a flood of alerts.** I shortened the maintenance window and added a Pod Disruption Budget for the shared API, so patching couldn't take all its replicas down at once.
2. **Services crashed when an API they depend on wasn't ready yet.** I added a startup wait for that API. Alerts dropped the following week.
3. **Patching still produced some alerts, fewer than before.** I added a patch-window alert: anything that fires inside the patching window now goes out as one summary report instead of many separate alerts.

After these changes, weekly production alert messages were down by more than 90% from launch week. That figure is an estimate from replaying the Alertmanager routing over the alert history. The Kubernetes side of these fixes is in [the first weeks in production](/case-studies/first-weeks-kubernetes-production-aks/).

Staging is still noisy. A single workload stuck in an out-of-memory loop accounts for a large share of staging alerts. Fixing that one workload is the biggest remaining win, and it's a good reminder that noise usually comes from a few sources, not many.

## What broke: the hub ran out of room

Early on, some Mimir and Loki pods in the hubs started failing. Log volume from the spokes was much higher than I'd sized for, their persistent volumes filled up, and pods crashed.

I fixed it in two places:

- **At the source.** I stopped shipping health-check request logs. They were a large share of the volume and nobody ever queried them.
- **At the hub.** I increased the persistent volume sizes.

The lesson: decide what's worth shipping before you size storage. Dropping useless logs at the edge is cheaper than storing and indexing them.

## What I'd change

- **One agent instead of two.** Alloy in place of Prometheus Agent Mode plus Fluent Bit.
- **Separate tenants for production and staging.** Today one hub serves all tenants and both environments, separated by labels. Labels are enough to filter queries, but they don't give each environment its own limits or retention. Native Mimir and Loki tenants per environment would let production get its own retention and limits, and would stop staging noise from eating into production capacity.
- **Traces.** Logs and metrics are in place. Traces are the missing third signal.

## Moving beyond Azure

The design isn't tied to Azure. Collectors, hubs, rules and dashboards all stay the same. Moving to AWS or GCP means pointing Mimir and Loki at S3 or GCS instead of Blob Storage, and swapping VNet peering for that cloud's private networking.

## Stack

AKS, Prometheus (Agent Mode, Operator), Node Exporter, kube-state-metrics, Fluent Bit, Grafana Mimir, Grafana Loki, Grafana, Alertmanager, Azure Blob Storage, VNet peering.
