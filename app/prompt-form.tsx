"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { captureBrowserEvent } from "@/lib/events.client";
import { savePrompt } from "@/lib/prompt-storage";
import type { TemplateId } from "@/lib/events";
import { GitHubIcon } from "./icons";
import styles from "./page.module.css";

type TemplateOption = {
  id: TemplateId;
  label: string;
  placeholder: string;
};

const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: "portfolio",
    label: "Portfolio",
    placeholder:
      "Describe your portfolio (your role, projects, city, contact) — we’ll use the Portfolio template as a visual reference…",
  },
  {
    id: "landing",
    label: "Landing page",
    placeholder:
      "Describe your product or launch (what it is, price, features) — we’ll use the Landing page template as a visual reference…",
  },
  {
    id: "link",
    label: "Link page",
    placeholder:
      "Describe your link page (who you are, your links, shop or schedule) — we’ll use the Link page template as a visual reference…",
  },
];

const DEFAULT_PLACEHOLDER =
  "Describe your site, or paste your resume: “Portfolio for a frontend engineer in Lisbon, 5 years, design systems…”";

export function PromptForm() {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | null>(
    null,
  );

  function toggleTemplate(id: TemplateId) {
    setSelectedTemplate((current) => (current === id ? null : id));
    textareaRef.current?.focus();
  }

  function addGithub() {
    setValue(
      (current) =>
        current + (current ? "\n" : "") + "GitHub: github.com/mayaokafor",
    );
    textareaRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = value.trim();

    if (!prompt) {
      textareaRef.current?.focus();
      return;
    }

    captureBrowserEvent("prompt_submitted", {
      source: "prompt",
      prompt_length: prompt.length,
      template: selectedTemplate,
    });
    savePrompt(prompt, selectedTemplate);
    router.push(isSignedIn ? "/editor" : "/sign-up");
  }

  const activeOption = TEMPLATE_OPTIONS.find(
    (option) => option.id === selectedTemplate,
  );

  return (
    <form className={styles.prompt} onSubmit={handleSubmit}>
      <textarea
        ref={textareaRef}
        id="pt"
        aria-label="Describe your site"
        placeholder={activeOption?.placeholder ?? DEFAULT_PLACEHOLDER}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className={styles.pbar}>
        <button type="button" className={styles.pbtn} onClick={addGithub}>
          <GitHubIcon />
          Add GitHub
        </button>
        <span className={styles.sep} />
        {TEMPLATE_OPTIONS.map((option) => {
          const isSelected = selectedTemplate === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              className={`${styles.pbtn} ${isSelected ? styles.pbtnActive : ""}`}
              onClick={() => toggleTemplate(option.id)}
            >
              {option.label}
            </button>
          );
        })}
        <button
          className={styles.send}
          type="submit"
          aria-label="Build my site"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </div>
    </form>
  );
}
