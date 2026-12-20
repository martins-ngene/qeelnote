// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  render,
  fireEvent,
  screen,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { App } from "./app";
import { call, open, type Host } from "./client";

const { invoke, route } = vi.hoisted(() => ({
  invoke: vi.fn(),
  route: vi.fn(),
}));
vi.mock("@forge/bridge", () => ({ invoke, router: { open: route }, view: {} }));
const ok = (data: unknown) => ({ ok: true, data });
const decision = {
  id: "QN-100",
  title: "Test policy",
  statement: "Approve the test policy",
  status: "active",
  sources: [
    {
      id: "private",
      accessRestricted: true,
      title: "Private source",
      excerpt: "Secret text",
      url: "https://example.org/private",
    },
  ],
  alternatives: [],
  links: [],
  stakeholders: [],
};
const handlers: Record<string, unknown> = {
  listTopicsAndTemplates: ok({ topics: [], templates: [] }),
  suggestStakeholders: ok({ members: [] }),
  getIssueDecisions: ok({ decisions: [decision] }),
  getDecision: ok({ decision, supersedeChain: [], openConflicts: [] }),
  getDecisionContext: { ok: false, error: { code: "TWG_UNAVAILABLE" } },
  recordDecision: ok({ decision, newConflicts: [{}] }),
  getPageDecisionsSummary: ok({
    confirmedCount: 0,
    suggestedCount: 1,
    decisions: [],
    suggestions: [
      {
        id: "candidate",
        proposedStatement: "Use a new policy",
        confidence: 0.86,
        excerpt: "We agreed",
        sourceTitle: "Notes",
      },
    ],
  }),
  confirmSuggestion: ok({ decision, newConflicts: [] }),
};
beforeEach(() => {
  vi.clearAllMocks();
  invoke.mockImplementation(async (key) => handlers[key]);
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(cleanup);
function mount(host: Partial<Host>) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App
        host={{
          accountId: "viewer",
          url: "https://example.org/browse/QA-1",
          ...host,
        }}
      />
    </QueryClientProvider>,
  );
}
it("accepts bridge envelopes with metadata and preserves validation fields", async () => {
  invoke.mockResolvedValueOnce({ body: ok({ topics: [], templates: [] }) });
  expect(await call("listTopicsAndTemplates", {})).toHaveProperty("topics");
  invoke.mockResolvedValueOnce({
    ok: false,
    error: { code: "VALIDATION_ERROR", field: "title", message: "Required" },
  });
  await expect(call("listTopicsAndTemplates", {})).rejects.toMatchObject({
    field: "title",
  });
});
it("opens HTTPS links through Forge only", () => {
  open("javascript:void(0)");
  open("https://example.org");
  expect(route).toHaveBeenCalledTimes(1);
  expect(route).toHaveBeenCalledWith("https://example.org");
});
it("shows the decision independently and hides restricted source information", async () => {
  mount({ issueKey: "QA-1" });
  fireEvent.click(await screen.findByText("Test policy"));
  await screen.findByText("Approve the test policy");
  await screen.findByText(/Source excerpt hidden/);
  expect(document.body.textContent).not.toMatch(/Secret text|Private source/);
  expect(
    await screen.findAllByText(/Teamwork Graph is temporarily unavailable/),
  ).toHaveLength(2);
});
it("starts both reads even when the decision has not returned", async () => {
  const button = () => screen.findByText("Test policy");
  mount({ issueKey: "QA-1" });
  const target = await button();
  invoke.mockImplementation(() => new Promise(() => {}));
  fireEvent.click(target);
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith("getDecisionContext", {
      decisionId: decision.id,
    }),
  );
  expect(invoke).toHaveBeenCalledWith("getDecision", {
    decisionId: decision.id,
  });
});
it("auto-links the Jira issue and flags a new conflict after recording", async () => {
  mount({ issueKey: "QA-1" });
  fireEvent.click(await screen.findByText(/Record decision/));
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: "New policy" },
  });
  fireEvent.change(screen.getByLabelText("Decision"), {
    target: { value: "Use the new policy" },
  });
  fireEvent.click(screen.getByText("Confirm decision"));
  await screen.findByText(/New conflict detected/);
  expect(invoke).toHaveBeenCalledWith(
    "recordDecision",
    expect.objectContaining({
      links: [
        {
          targetType: "work_item",
          targetLabel: "QA-1",
          targetAri: "QA-1",
          relation: "affects",
        },
      ],
    }),
  );
});
it("requires a second, explicit human confirmation for a byline suggestion", async () => {
  mount({ pageId: "44" });
  await screen.findByText(/86% match/);
  expect(invoke).toHaveBeenCalledWith("getPageDecisionsSummary", {
    pageId: "44",
  });
  fireEvent.click(screen.getByText(/Review & confirm/));
  expect(invoke.mock.calls.some(([k]) => k === "confirmSuggestion")).toBe(
    false,
  );
  fireEvent.click(screen.getByText("Confirm suggestion"));
  await screen.findByText(/Saved QN-100/);
  expect(invoke).toHaveBeenCalledWith(
    "confirmSuggestion",
    expect.objectContaining({
      suggestionId: "candidate",
      decidedByAccountId: "viewer",
    }),
  );
});

function register() {
  handlers.listDecisions = ok({
    items: [],
    totalCount: 0,
    nextCursor: null,
    counts: {
      active: 0,
      proposed: 0,
      openSuggestions: 2,
      openConflicts: 1,
      stale: 0,
    },
  });
  mount({});
}
it("forwards register filters and keeps them when switching to timeline", async () => {
  register();
  await screen.findByText("0 decisions");
  fireEvent.change(screen.getByLabelText("Search"), {
    target: { value: "policy" },
  });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "active" },
  });
  fireEvent.click(screen.getByText("Apply filters"));
  fireEvent.click(screen.getAllByText("Timeline")[0]);
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith(
      "listDecisions",
      expect.objectContaining({
        query: "policy",
        view: "timeline",
        status: ["active"],
      }),
    ),
  );
});
it("requires the decision and updated statement to clarify a conflict", async () => {
  handlers.listConflicts = ok({
    items: [
      {
        id: "pair",
        decisionA: decision,
        decisionB: { ...decision, id: "QN-101" },
        severity: "high",
        reason: "Overlap",
      },
    ],
  });
  handlers.resolveConflict = ok({});
  register();
  fireEvent.click((await screen.findAllByText("Conflicts 1"))[0]);
  const resolve = await screen.findByText("Resolve conflict");
  fireEvent.click(resolve);
  expect(invoke.mock.calls.some(([k]) => k === "resolveConflict")).toBe(false);
  fireEvent.change(screen.getByLabelText(/Decision to clarify/), {
    target: { value: "QN-101" },
  });
  fireEvent.change(screen.getByLabelText("Clarified statement"), {
    target: { value: "Only internal projects" },
  });
  fireEvent.click(resolve);
  await screen.findByText("Conflict resolved");
  expect(invoke).toHaveBeenCalledWith(
    "resolveConflict",
    expect.objectContaining({
      winningDecisionId: "QN-101",
      resolution: "scope",
      scopedStatementUpdate: "Only internal projects",
    }),
  );
});
it("shows paused budget and saves typed settings without publishing", async () => {
  handlers.getSettings = ok({
    spaceKeys: ["HR"],
    projectKeys: [],
    scanFrequency: "daily",
    dailyTokenBudget: 500,
    budgetPaused: true,
    budgetUsedToday: 500,
    defaultReviewCadenceDays: 30,
  });
  handlers.updateSettings = ok({});
  register();
  fireEvent.click(screen.getAllByText("Settings")[0]);
  await screen.findByText(/Scanning paused/);
  fireEvent.change(screen.getByLabelText("Project keys"), {
    target: { value: "QA, DEV" },
  });
  fireEvent.click(screen.getByText("Save changes"));
  await screen.findByText("Settings saved");
  expect(invoke).toHaveBeenCalledWith("updateSettings", {
    spaceKeys: ["HR"],
    projectKeys: ["QA", "DEV"],
    scanFrequency: "daily",
    dailyTokenBudget: 500,
    defaultReviewCadenceDays: 30,
  });
});
