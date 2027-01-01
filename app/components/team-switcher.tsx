"use client";

import { OrganizationSwitcher } from "@clerk/nextjs";

type TeamSwitcherProps = {
  tone?: "light" | "dark";
};

export function TeamSwitcher({ tone = "light" }: TeamSwitcherProps) {
  const isDark = tone === "dark";

  return (
    <OrganizationSwitcher
      hidePersonal={false}
      createOrganizationMode="modal"
      organizationProfileMode="modal"
      afterCreateOrganizationUrl="/dashboard"
      afterSelectOrganizationUrl="/dashboard"
      afterSelectPersonalUrl="/dashboard"
      afterLeaveOrganizationUrl="/dashboard"
      appearance={{
        elements: isDark
          ? {
              rootBox: {
                display: "inline-flex",
                alignItems: "center",
              },
              organizationSwitcherTrigger: {
                color: "#f3f7f2",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                backgroundColor: "rgba(255, 255, 255, 0.06)",
                borderRadius: "9999px",
                padding: "4px 10px 4px 6px",
                fontSize: "13px",
              },
              organizationPreviewMainIdentifier: {
                color: "#f3f7f2",
                fontWeight: "500",
              },
              organizationSwitcherTriggerIcon: {
                color: "rgba(243, 247, 242, 0.72)",
              },
            }
          : {
              rootBox: {
                display: "inline-flex",
                alignItems: "center",
              },
              organizationSwitcherTrigger: {
                border: "1px solid var(--line, #d7e3d9)",
                backgroundColor: "#ffffff",
                borderRadius: "9999px",
                padding: "4px 10px 4px 6px",
                fontSize: "13px",
              },
            },
      }}
    />
  );
}
