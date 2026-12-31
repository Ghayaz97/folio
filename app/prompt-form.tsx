"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { captureBrowserEvent } from "@/lib/events.client";
import { savePrompt } from "@/lib/prompt-storage";
import type { TemplateId } from "@/lib/events";
import { GitHubIcon } from "./icons";
import styles from "./page.module.css";

type Example = {
  id: TemplateId;
  label: string;
  prompt: string;
};

const EXAMPLES: Example[] = [
  {
    id: "portfolio",
    label: "Portfolio",
    prompt:
      "Portfolio for a frontend engineer, 5 years, React and design systems. I want something clean and fast.",
  },
  {
    id: "landing",
    label: "Landing page",
    prompt:
      "Landing page for Brew Log, an app that saves your home coffee recipes. Launching next month on the App Store. Big type and bold color.",
  },
  {
    id: "link",
    label: "Link page",
    prompt:
      "Link page for a ceramics artist in Porto: my shop, my Instagram and the markets I'm at this month.",
  },
];

export function PromptForm() {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const [exampleId, setExampleId] = useState<TemplateId | null>(null);

  function chooseExample(example: Example) {
    setValue(example.prompt);
    setExampleId(example.id);
    textareaRef.current?.focus();
  }

  function addGithub() {
    setValue(
      (current) =>
        current + (current ? "\n" : "") + "GitHub: github.com/mayaokafor",
    );
    setExampleId(null);
    textareaRef.current?.focus();
  }

  function handleChange(next: string) {
    setValue(next);
    if (exampleId) {
      const example = EXAMPLES.find((item) => item.id === exampleId);
      if (!example || example.prompt !== next) {
        setExampleId(null);
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = value.trim();

    if (!prompt) {
      textareaRef.current?.focus();
      return;
    }

    captureBrowserEvent("prompt_submitted", {
      source: exampleId ? "example" : "prompt",
      prompt_length: prompt.length,
      template: exampleId,
    });
    savePrompt(prompt);
    router.push(isSignedIn ? "/dashboard" : "/sign-up");
  }

  return (
    <form className={styles.prompt} onSubmit={handleSubmit}>
      <textarea
        ref={textareaRef}
        id="pt"
        aria-label="Describe your site"
        placeholder="Describe your site, or paste your resume: “Portfolio for a frontend engineer in Lisbon, 5 years, design systems…”"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
      />
      <div className={styles.pbar}>
        <button type="button" className={styles.pbtn} onClick={addGithub}>
          <GitHubIcon />
          Add GitHub
        </button>
        <span className={styles.sep} />
        {EXAMPLES.map((example) => (
          <button
            key={example.id}
            type="button"
            className={styles.pbtn}
            onClick={() => chooseExample(example)}
          >
            {example.label}
          </button>
        ))}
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
