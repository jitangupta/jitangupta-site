export interface Service {
  id: string;
  /** Short name for the home page card */
  name: string;
  /** Full offer name on /services */
  offer: string;
  audience: string;
  summary: string;
  outcomes: string[];
  firstStep: string;
  proof: { text: string; linkLabel: string; href: string };
}

export const services: Service[] = [
  {
    id: "kubernetes-migration",
    name: "Kubernetes migration",
    offer: "Kubernetes migration assessment",
    audience: "Teams on VMs planning a move to AKS, EKS or OKE",
    summary: "A target architecture and a migration plan your team can act on, with the way back planned before the way forward.",
    outcomes: [
      "Current-state review",
      "Target architecture",
      "Migration plan with a rollback path",
      "Risk list",
    ],
    firstStep: "Starts with a review of what runs on your VMs today.",
    proof: {
      text: "I moved a 400+ tenant SaaS from Azure VMs to AKS with zero downtime per tenant.",
      linkLabel: "Read the AKS case study",
      href: "/case-studies/multi-tenant-aks-migration/",
    },
  },
  {
    id: "observability",
    name: "Observability setup",
    offer: "Observability setup",
    audience: "Teams on Kubernetes with noisy or missing alerting",
    summary: "Metrics, logs and alerts in one place, tuned until an alert means someone should do something.",
    outcomes: [
      "Grafana, Loki and Mimir setup",
      "Alert rules tuned to what gets acted on",
      "Dashboards",
      "Runbook",
    ],
    firstStep: "Starts with the alerts you get now, and which ones anyone acts on.",
    proof: {
      text: "On a 400+ tenant platform, I cut weekly production alert messages from about 270 to under 25. The case study covers the tracing and logging we put in place before that platform's migration.",
      linkLabel: "Read the observability section",
      href: "/case-studies/multi-tenant-aks-migration/#observability-seeing-inside-the-multi-version-system",
    },
  },
  {
    id: "ai-on-your-platform",
    name: "AI on your platform",
    offer: "AI on your platform",
    audience: "Teams wanting RAG, MCP servers or agents on their own cloud",
    summary: "One scoped proof of concept on your infrastructure, evaluated honestly, then handed over.",
    outcomes: [
      "Scoped proof of concept on your infrastructure",
      "Evaluation of what works and what doesn't",
      "Handover to your team",
    ],
    firstStep: "Starts with one use case, small enough to evaluate.",
    proof: {
      text: "I built a working RAG proof of concept that plans tenant releases. It is not in production, and the case study says what is still unproven.",
      linkLabel: "Read the release orchestration case study",
      href: "/case-studies/probabilistic-deployment-orchestration/",
    },
  },
];
