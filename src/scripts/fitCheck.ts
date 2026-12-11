const METRIKA_ID = 100451952;
const FEEDBACK_MS = 2000;

type Metrika = (id: number, method: "reachGoal", goal: string, params: Record<string, string>) => void;

// Metrika only loads in production, and only on layouts that include it.
const trackClick = (element: HTMLElement) => {
  const metrika = (window as Window & { ym?: Metrika }).ym;
  if (!metrika) return;
  metrika(METRIKA_ID, "reachGoal", "fit_check_click", {
    ...(element.dataset.fitAssistant && { assistant: element.dataset.fitAssistant }),
    location: element.dataset.fitLocation ?? "",
    path: window.location.pathname,
  });
};

const setUpCopyButton = (button: HTMLButtonElement) => {
  const status = button.parentElement?.querySelector<HTMLElement>("[data-fit-status]");
  const defaultLabel = button.textContent;
  let resetTimer: number | undefined;

  const showFeedback = (message: string) => {
    window.clearTimeout(resetTimer);
    button.textContent = message;
    if (status) status.textContent = message;
    resetTimer = window.setTimeout(() => {
      button.textContent = defaultLabel;
      if (status) status.textContent = "";
    }, FEEDBACK_MS);
  };

  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.fitPrompt ?? "");
      showFeedback("Copied");
    } catch (error) {
      console.error("Could not copy the fit-check prompt", error);
      showFeedback("Copy failed");
    }
  });
  button.hidden = false;
};

export const setUpFitCheck = () => {
  document.querySelectorAll<HTMLButtonElement>("button[data-fit-prompt]").forEach(setUpCopyButton);
  document.querySelectorAll<HTMLElement>("[data-fit-location]").forEach((element) => {
    element.addEventListener("click", () => trackClick(element));
  });
};
