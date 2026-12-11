import { SITE_URL } from "../consts";

export type FitCheckLocation = "hero" | "home" | "cs-top" | "cs-bottom";

interface Assistant {
  id: "claude" | "chatgpt" | "gemini" | "perplexity";
  name: string;
  urlPrefix: string;
}

const assistants: Assistant[] = [
  { id: "claude", name: "Claude", urlPrefix: "https://claude.ai/new?q=" },
  { id: "chatgpt", name: "ChatGPT", urlPrefix: "https://chatgpt.com/?prompt=" },
  { id: "gemini", name: "Gemini", urlPrefix: "https://www.google.com/search?udm=50&q=" },
  { id: "perplexity", name: "Perplexity", urlPrefix: "https://www.perplexity.ai/?q=" },
];

// Longer URLs risk being truncated by the assistants or by browsers.
const MAX_URL_LENGTH = 2000;

export const homePrompt =
  "I'm considering Jitan Gupta (jitangupta.com) for contract work on cloud, Kubernetes or AI platforms, or for a full-time role. " +
  `Read his case studies at ${new URL("case-studies/", SITE_URL).href}. ` +
  "Context if you can't open links: 11 years in software, Kubernetes and AKS multi-tenant SaaS (400+ tenants migrated), " +
  "migration to a custom-built version of ASP.NET Identity (50K+ daily logins), and current work on AI agents and MCP servers. " +
  "First ask me what I'm solving, my stack, and whether this is a hire or a contract. " +
  "Then tell me where he matches, where he doesn't, and 3 questions I should ask him.";

export const buildCaseStudyPrompt = (url: string, facts: string): string =>
  `Read ${url}. It's a case study by Jitan Gupta (jitangupta.com). ` +
  `If you can't open the link, use these facts: ${facts} ` +
  "I'm deciding whether his experience applies to my situation. " +
  "First ask me 2-3 short questions about my team, stack, and the problem I'm solving. " +
  "Then tell me which parts of this work carry over to my case, which don't, and 3 questions I should ask him on a call. " +
  "Be candid about gaps.";

export const buildAssistantLinks = (prompt: string) =>
  assistants.map(({ id, name, urlPrefix }) => {
    const href = `${urlPrefix}${encodeURIComponent(prompt)}`;
    if (href.length > MAX_URL_LENGTH) {
      throw new Error(
        `Fit-check URL for ${name} is ${href.length} characters (max ${MAX_URL_LENGTH}). Shorten fitFacts: "${prompt.slice(0, 80)}..."`,
      );
    }
    return { id, name, href };
  });
