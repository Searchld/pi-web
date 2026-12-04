import { translateSystemPromptForDisplay } from "@/lib/system-prompt-display";

import type { Translate } from "@/lib/i18n/types";

interface Props {
  loading: boolean;
  prompt: string | null;
  locale: string;
  translate: Translate;
}

export function SystemPromptPanel({ loading, prompt, locale, translate }: Props) {
  return (
    <section className="system-prompt-panel" aria-label={translate("system.prompt")}>
      <div className="system-prompt-scroll">
        {prompt ? (
          <div className="system-prompt-text">{translateSystemPromptForDisplay(prompt, locale)}</div>
        ) : (
          <div className="system-prompt-empty">
            {prompt === ""
              ? translate("system.empty")
              : loading
                ? translate("system.loading")
                : translate("system.load")}
          </div>
        )}
      </div>

    </section>
  );
}
