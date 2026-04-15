import type { MockDb } from "./db";
import { hashPassword } from "./jwt";

export async function buildSeedDb(): Promise<MockDb> {
  const now = new Date().toISOString();
  const testerHash = await hashPassword("password123");
  const aliceHash = await hashPassword("password123");

  const testerId = crypto.randomUUID();
  const aliceId = crypto.randomUUID();
  const projectId = crypto.randomUUID();

  // Extra owned projects so pagination (page_size=9) produces >1 page.
  // Timestamps are spaced a minute apart so the created_at desc sort is stable.
  const extraProjects = [
    ["Mobile app v2", "Native iOS + Android parity pass."],
    ["Design system", "Consolidate tokens across product surfaces."],
    ["Onboarding revamp", "Reduce time-to-first-value for new signups."],
    ["Billing migration", "Move legacy plans to the new pricing engine."],
    ["Accessibility audit", "Section 508 pass across marketing and app."],
    ["Q3 roadmap planning", "Prioritize themes for the next quarter."],
    ["Docs overhaul", "Restructure help center IA and search."],
    ["API v2 spec", "Draft OpenAPI contracts and backwards-compat plan."],
    ["Analytics pipeline", "Swap Segment for an in-house event bus."],
    ["Security review", "Quarterly pen-test remediation tracking."],
  ].map(([name, description], i) => ({
    id: crypto.randomUUID(),
    name,
    description,
    owner_id: testerId,
    // Older than the seed project below so Website Redesign stays on page 1.
    created_at: new Date(Date.now() - (i + 1) * 60_000).toISOString(),
  }));

  const tester = {
    id: testerId,
    name: "Test User",
    email: "test@example.com",
    password_hash: testerHash,
    created_at: now,
  };
  const alice = {
    id: aliceId,
    name: "Alice Park",
    email: "alice@example.com",
    password_hash: aliceHash,
    created_at: now,
  };

  const project = {
    id: projectId,
    name: "Website Redesign",
    description: "Refresh the marketing site for Q2.",
    owner_id: testerId,
    created_at: now,
  };

  const tasks = [
    {
      id: crypto.randomUUID(),
      title: "Audit current pages",
      description: "Catalog existing routes and content.",
      status: "done" as const,
      priority: "medium" as const,
      project_id: projectId,
      assignee_id: testerId,
      due_date: "2026-04-05",
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      title: "Design homepage hero",
      description: "Two concepts, mobile-first.",
      status: "in_progress" as const,
      priority: "high" as const,
      project_id: projectId,
      assignee_id: aliceId,
      due_date: "2026-04-20",
      created_at: now,
      updated_at: now,
    },
    {
      id: crypto.randomUUID(),
      title: "Set up analytics",
      description: null,
      status: "todo" as const,
      priority: "low" as const,
      project_id: projectId,
      assignee_id: null,
      due_date: null,
      created_at: now,
      updated_at: now,
    },
  ];

  return {
    users: [tester, alice],
    projects: [project, ...extraProjects],
    tasks,
  };
}
