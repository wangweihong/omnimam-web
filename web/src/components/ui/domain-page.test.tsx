import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Button } from "./button";
import { DomainHero } from "./domain-hero";
import { DomainActions, DomainPage, DomainSummary, RecentContent, SubmoduleGrid } from "./domain-page";
import { SubmoduleCard } from "./submodule-card";

afterEach(cleanup);

describe("DomainPage", () => {
  it("composes the shared Demo domain hierarchy", () => {
    const { container } = render(
      <DomainPage
        tone="assets"
        hero={<DomainHero
          eyebrow="Domain"
          title="Asset Library"
          description="Asset description"
          actions={<DomainActions>
            <Button>Upload</Button>
            <Button variant="outline">New collection</Button>
          </DomainActions>}
        />}
        submodules={<SubmoduleGrid title="Submodules" description="Domain navigation" action={<Button variant="ghost">View all</Button>}>
          <SubmoduleCard icon="A" title="Asset browser" description="Browse assets" />
        </SubmoduleGrid>}
        summary={<DomainSummary
          title="Domain overview"
          description="Operational summary"
          meta="Realtime"
          items={[{ label: "All assets", value: "12,846" }]}
        />}
        recent={<RecentContent title="Recent content" description="Recently updated" action={<Button variant="ghost">Filter</Button>}>
          <div>Summer portraits</div>
        </RecentContent>}
      />,
    );

    expect(container.querySelector('[data-slot="domain-page"]')).toHaveAttribute("data-domain", "assets");
    expect(container.querySelector('[data-slot="domain-actions"]')).toContainElement(screen.getByRole("button", { name: "Upload" }));
    expect(screen.getByRole("heading", { level: 1, name: "Asset Library" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Submodules" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Domain overview" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Recent content" })).toBeInTheDocument();
    expect(screen.getByText("12,846")).toBeInTheDocument();
    expect(screen.getByText("Summer portraits")).toBeInTheDocument();
  });

  it("owns the recent-content empty state", () => {
    render(
      <RecentContent title="Recent content" description="Recently updated" state="No recent content">
        <div>Hidden child</div>
      </RecentContent>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No recent content");
    expect(screen.queryByText("Hidden child")).not.toBeInTheDocument();
  });
});
