import { createRoot } from "react-dom/client";
import { view } from "@forge/bridge";
import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import type * as T from "../../../src/registry/types";
import {
  call,
  useRead,
  values,
  issueLinks,
  split,
  open,
  type Host,
} from "./client";
import "@fontsource-variable/figtree";
import "@fontsource-variable/space-grotesk";
import "./style.css";

type Draft = { suggestion?: T.SuggestionDTO; decision?: T.DecisionDTO };
type Problem = Error & Partial<T.ResolverErrorPayload>;
function message(e: Problem) {
  switch (e.code) {
    case "PERMISSION_DENIED":
      return "You don’t have permission to view this content.";
    case "NOT_FOUND":
      return "This item is no longer available.";
    case "TWG_UNAVAILABLE":
      return "Teamwork Graph is temporarily unavailable.";
    case "HUMAN_CONFIRM_REQUIRED":
      return "Review the decision and click Confirm to continue.";
    case "BUDGET_EXCEEDED":
      return "Scanning paused. Check your daily budget in Settings.";
    case "CONFLICT_ALREADY_RESOLVED":
      return "A teammate already resolved this conflict. The list has been refreshed.";
    case "VALIDATION_ERROR":
      return e.message;
    default:
      return "Could not complete the request. Please try again.";
  }
}
function Result<D>({
  q,
  children,
}: {
  q: UseQueryResult<D>;
  children: (d: D) => ReactNode;
}) {
  if (q.error)
    return (
      <p role="alert">
        {message(q.error)} <button onClick={() => q.refetch()}>Retry</button>
      </p>
    );
  if (q.isPending)
    return (
      <p className="loading" role="status">
        Loading…
      </p>
    );
  return <>{children(q.data)}</>;
}
const tabs = [
  "Register",
  "Timeline",
  "Suggestions",
  "Conflicts",
  "Needs review",
  "Settings",
] as const;
type Tab = (typeof tabs)[number];
export function App({ host }: { host: Host }) {
  const embedded = !!(host.issueKey || host.pageId);
  const [tab, setTab] = useState<Tab>("Register"),
    [id, select] = useState(""),
    [draft, edit] = useState<Draft>(),
    [notice, setNotice] = useState(""),
    [flag, setFlag] = useState(false);
  const [filters, filter] = useState<T.ListDecisionsInput>({}),
    [cursor, page] = useState<string>(),
    [checked, check] = useState<string[]>([]);
  const menu = useRef<HTMLDialogElement>(null);
  const cache = useQueryClient();
  const write = useMutation({
    mutationFn: (job: () => Promise<string>) => job(),
    onMutate: () => {
      setNotice("");
    },
    onSuccess: (s) => {
      setNotice(s);
      check([]);
      cache.invalidateQueries();
    },
    onError: (e: Problem) => {
      if (
        e.code === "CONFLICT_ALREADY_RESOLVED" ||
        e.code === "PERMISSION_DENIED"
      )
        cache.resetQueries();
    },
  });
  function go(t: Tab) {
    menu.current?.close();
    setTab(t);
    select("");
    page(undefined);
    check([]);
    setFlag(false);
    setNotice("");
    write.reset();
  }
  const list = useRead(
    "listDecisions",
    {
      ...filters,
      view: tab === "Timeline" ? "timeline" : "list",
      cursor,
      limit: 20,
      status: tab === "Needs review" ? ["stale"] : filters.status,
    },
    !embedded && !id && ["Register", "Timeline", "Needs review"].includes(tab),
  );
  const counts = useRead("listDecisions", { limit: 1 }, !embedded).data?.counts;
  const topics = useRead("listTopicsAndTemplates", {}, !!draft || !embedded);
  const inbox = useRead(
    "listSuggestions",
    { status: "new", cursor },
    tab === "Suggestions",
  );
  const conflicts = useRead(
    "listConflicts",
    { status: "open" },
    tab === "Conflicts",
  );
  const byline = useRead(
    "getPageDecisionsSummary",
    { pageId: host.pageId || "" },
    !!host.pageId && !id,
  );
  const panel = useRead(
    "getIssueDecisions",
    { issueKey: host.issueKey || "" },
    !!host.issueKey && !id,
  );
  const settings = useRead("getSettings", {}, tab === "Settings");
  const [digest, preview] = useState("");
  function dismiss(ids: string[]) {
    write.mutate(async () => {
      const r = await call("dismissSuggestions", { suggestionIds: ids });
      return r.dismissedCount + " dismissed";
    });
  }
  function cards(items: T.DecisionDTO[]) {
    return items.length ? (
      items.map((d) => (
        <article key={d.id}>
          <div className="row">
            <small>
              {d.id} · {d.decidedOn}
            </small>
            <span className={d.status}>{d.status}</span>
          </div>
          <h2>
            <button
              className="link"
              onClick={() => {
                select(d.id);
                setNotice("");
              }}
            >
              {d.title}
            </button>
          </h2>
          <p>
            {d.topicName} {d.spaceOrProject} · {d.decidedByAccountId}
          </p>
          {d.staleReasons?.map((x) => (
            <p key={x}>{x.replaceAll("_", " ")}</p>
          ))}
          {(d.status === "stale" ||
            (d.status === "active" && !!d.staleReasons?.length)) && (
            <button
              onClick={() =>
                write.mutate(async () => {
                  await call("transitionDecision", {
                    decisionId: d.id,
                    action: "mark_reviewed",
                  });
                  return "Reviewed";
                })
              }
            >
              Mark reviewed
            </button>
          )}
        </article>
      ))
    ) : (
      <article>
        No matching decisions. Record a decision or adjust your filters.
      </article>
    );
  }
  function suggestions(items: T.SuggestionDTO[]) {
    return items.length ? (
      items.map((s) => (
        <article className="ai" key={s.id}>
          <label>
            {!embedded && (
              <input
                type="checkbox"
                checked={checked.includes(s.id)}
                onChange={(e) =>
                  check(
                    e.target.checked
                      ? [...checked, s.id]
                      : checked.filter((x) => x !== s.id),
                  )
                }
              />
            )}{" "}
            AI suggestion · {Math.round(100 * s.confidence)}% match
          </label>
          <h2>{s.proposedStatement}</h2>
          <blockquote>
            <mark>{s.excerpt}</mark>
          </blockquote>
          <button className="link" onClick={() => open(s.sourceUrl)}>
            {s.sourceTitle} ↗
          </button>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                write.reset();
                edit({ suggestion: s });
              }}
            >
              Review & confirm
            </button>
            <button onClick={() => dismiss([s.id])}>Dismiss</button>
          </div>
        </article>
      ))
    ) : (
      <p>No new suggestions.</p>
    );
  }
  function next(c: string | null) {
    return (
      <div className="row">
        {cursor && <button onClick={() => page(undefined)}>First page</button>}
        {c && <button onClick={() => page(c)}>Next page →</button>}
      </div>
    );
  }
  function scan() {
    write.mutate(async () => {
      const r = await call("triggerManualScan", {});
      return r.budgetPaused
        ? "Budget paused. Check Settings."
        : r.enqueuedChunks +
            " chunks queued · " +
            r.skippedByPreFilter +
            " skipped";
    });
  }
  const navigation = (
    <nav>
      {tabs.map((t) => (
        <button
          key={t}
          aria-current={!id && tab === t ? "page" : undefined}
          onClick={() => go(t)}
        >
          {t}{" "}
          {t === "Suggestions"
            ? counts?.openSuggestions
            : t === "Conflicts"
              ? counts?.openConflicts
              : t === "Needs review"
                ? counts?.stale
                : ""}
        </button>
      ))}
    </nav>
  );
  return (
    <div className={embedded ? "embedded" : "shell"}>
      {!embedded && (
        <aside>
          <strong>Qeelnote.</strong>
          {navigation}
          <button
            className="menuTrigger"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
          >
            ☰
          </button>
          <dialog
            className="drawer"
            ref={menu}
            aria-label="Workspace navigation"
            onClick={(e) => {
              if (e.target === e.currentTarget) menu.current?.close();
            }}
          >
            <div>
              <header className="row">
                <strong>Qeelnote.</strong>
                <button
                  aria-label="Close navigation"
                  onClick={() => menu.current?.close()}
                >
                  ×
                </button>
              </header>
              <small>Workspace</small>
              {navigation}
              <button
                className="primary"
                onClick={() => {
                  menu.current?.close();
                  write.reset();
                  edit({});
                }}
              >
                ＋ Record decision
              </button>
            </div>
          </dialog>
        </aside>
      )}
      <main>
        <header className="row">
          {id || (embedded && tab !== "Register") ? (
            <button onClick={() => go(embedded ? "Register" : tab)}>
              ← Back
            </button>
          ) : (
            <small>{embedded ? "Qeelnote" : "Decision memory"}</small>
          )}
          <button
            className="primary"
            onClick={() => {
              write.reset();
              edit({});
            }}
          >
            ＋ Record decision
          </button>
        </header>
        {notice && <p role="status">{notice}</p>}
        {flag && (
          <button onClick={() => go("Conflicts")}>
            New conflict detected · Compare decisions →
          </button>
        )}
        {write.error && !draft && (
          <p role="alert">
            {message(write.error)}{" "}
            <button
              onClick={() =>
                go(
                  write.error?.code === "BUDGET_EXCEEDED"
                    ? "Settings"
                    : "Register",
                )
              }
            >
              {write.error.code === "BUDGET_EXCEEDED" ? "Settings" : "Back"}
            </button>
          </p>
        )}
        <fieldset disabled={write.isPending}>
          {id ? (
            <Detail
              key={id}
              id={id}
              select={select}
              edit={edit}
              run={write.mutate}
              compare={() => go("Conflicts")}
            />
          ) : tab === "Conflicts" ? (
            <>
              <h1>Conflicts</h1>
              <Result q={conflicts}>
                {(r) =>
                  r.items.length
                    ? r.items.map((c) => (
                        <Conflict key={c.id} c={c} run={write.mutate} />
                      ))
                    : "No open conflicts."
                }
              </Result>
            </>
          ) : host.pageId ? (
            <Result q={byline}>
              {(r) => (
                <>
                  <h2>
                    {r.confirmedCount} decisions · {r.suggestedCount} suggested
                  </h2>
                  {cards(r.decisions)}
                  {suggestions(r.suggestions)}
                </>
              )}
            </Result>
          ) : host.issueKey ? (
            <Result q={panel}>
              {(r) => (
                <>
                  <h2>Decisions affecting {host.issueKey}</h2>
                  {cards(r.decisions)}
                </>
              )}
            </Result>
          ) : tab === "Suggestions" ? (
            <>
              <h1>Suggestions inbox</h1>
              <div className="row">
                <button onClick={scan}>Scan now</button>
                <button
                  disabled={!checked.length}
                  onClick={() => dismiss(checked)}
                >
                  Dismiss selected ({checked.length})
                </button>
              </div>
              <Result q={inbox}>
                {(r) => (
                  <>
                    {suggestions(r.items)}
                    {next(r.nextCursor)}
                  </>
                )}
              </Result>
            </>
          ) : tab === "Settings" ? (
            <Result q={settings}>
              {(s) => (
                <>
                  <h1>Where Qeelnote looks.</h1>
                  <article>
                    <h2>Daily token budget</h2>
                    <progress
                      value={s.budgetUsedToday}
                      max={s.dailyTokenBudget}
                    />
                    {s.budgetUsedToday} / {s.dailyTokenBudget}
                    {s.budgetPaused && (
                      <p role="alert">
                        Scanning paused until the budget resets.
                      </p>
                    )}
                    <p>Last scan · {s.lastScanAt || "Not yet scanned"}</p>
                    <button onClick={scan}>Scan now</button>
                  </article>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const get = values(e.currentTarget);
                      write.mutate(async () => {
                        await call("updateSettings", {
                          spaceKeys: split(get("spaces")),
                          projectKeys: split(get("projects")),
                          scanFrequency: get("frequency") as T.ScanFrequency,
                          defaultReviewCadenceDays: +get("days"),
                          dailyTokenBudget: +get("budget"),
                        });
                        return "Settings saved";
                      });
                    }}
                  >
                    <label>
                      Space keys
                      <input
                        name="spaces"
                        defaultValue={s.spaceKeys.join(", ")}
                      />
                    </label>
                    <label>
                      Project keys
                      <input
                        name="projects"
                        defaultValue={s.projectKeys.join(", ")}
                      />
                    </label>
                    <label>
                      Frequency
                      <select name="frequency" defaultValue={s.scanFrequency}>
                        <option value="hourly">Hourly</option>
                        <option value="every_6h">Every six hours</option>
                        <option value="daily">Daily</option>
                      </select>
                    </label>
                    <label>
                      Review cadence in days
                      <input
                        required
                        min="1"
                        type="number"
                        name="days"
                        defaultValue={s.defaultReviewCadenceDays}
                      />
                    </label>
                    <label>
                      Daily tokens
                      <input
                        required
                        type="number"
                        min="1"
                        name="budget"
                        defaultValue={s.dailyTokenBudget}
                      />
                    </label>
                    <button className="primary">Save changes</button>
                  </form>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const spaceKey = values(e.currentTarget)("space");
                      write.mutate(async () => {
                        const r = await call("generateWeeklyDigest", {
                          spaceKey,
                          publishToConfluence: false,
                        });
                        preview(r.markdown);
                        return "Digest ready";
                      });
                    }}
                  >
                    <label>
                      Space key
                      <input required name="space" />
                    </label>
                    <button>Preview weekly digest</button>
                    <pre>{digest}</pre>
                  </form>
                </>
              )}
            </Result>
          ) : (
            <>
              <small>{tab}</small>
              <h1>
                {tab === "Timeline"
                  ? "How the decisions unfolded."
                  : tab === "Needs review"
                    ? "Decisions due for review."
                    : "Every decision, and why."}
              </h1>
              {counts && (
                <div className="stats">
                  {[
                    ["Active", counts.active],
                    ["Proposed", counts.proposed],
                    ["Suggestions", counts.openSuggestions],
                    ["Open conflicts", counts.openConflicts],
                  ].map(([name, n]) => (
                    <article key={name}>
                      {name}
                      <h2>{n}</h2>
                    </article>
                  ))}
                </div>
              )}
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const get = values(e.currentTarget);
                  filter({
                    query: get("query"),
                    status: get("status")
                      ? [get("status") as T.DecisionStatus]
                      : undefined,
                    topicId: get("topicId"),
                    teamAri: get("teamAri"),
                    spaceOrProject: get("space"),
                    fromDate: get("fromDate"),
                    toDate: get("toDate"),
                  });
                  page(undefined);
                }}
              >
                <input
                  name="query"
                  placeholder="Search decisions"
                  aria-label="Search"
                  defaultValue={filters.query}
                />
                {tab !== "Needs review" && (
                  <select
                    name="status"
                    aria-label="Status"
                    defaultValue={filters.status?.[0]}
                  >
                    <option value="">All statuses</option>
                    {[
                      "active",
                      "proposed",
                      "superseded",
                      "reversed",
                      "stale",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                )}
                <select
                  name="topicId"
                  aria-label="Topic"
                  defaultValue={filters.topicId}
                >
                  <option value="">All topics</option>
                  {topics.data?.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <input
                  name="teamAri"
                  placeholder="Team ARI"
                  defaultValue={filters.teamAri}
                />
                <input
                  name="space"
                  placeholder="Space or project"
                  defaultValue={filters.spaceOrProject}
                />
                <label>
                  From
                  <input
                    type="date"
                    name="fromDate"
                    defaultValue={filters.fromDate}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    name="toDate"
                    defaultValue={filters.toDate}
                  />
                </label>
                <button className="primary">Apply filters</button>
                <button
                  type="button"
                  onClick={() =>
                    write.mutate(async () => {
                      const r = await call("exportDecisionsCsv", {
                        spaceOrProject: filters.spaceOrProject,
                        status:
                          tab === "Needs review" ? ["stale"] : filters.status,
                      });
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(
                        new Blob([r.csv], { type: "text/csv;charset=utf-8" }),
                      );
                      a.download = r.filename;
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                      return r.rowCount + " rows exported by space and status";
                    })
                  }
                >
                  Export CSV
                </button>
              </form>
              {filters.spaceOrProject && (
                <Health scope={filters.spaceOrProject} />
              )}
              <Result q={list}>
                {(r) => (
                  <div className={tab === "Timeline" ? "timeline" : ""}>
                    {r.totalCount} decisions{cards(r.items)}
                    {next(r.nextCursor)}
                  </div>
                )}
              </Result>
            </>
          )}
        </fieldset>
        {draft && (
          <Editor
            draft={draft}
            host={host}
            topics={topics}
            error={write.error}
            busy={write.isPending}
            cancel={() => {
              edit(undefined);
              write.reset();
            }}
            save={(fn) =>
              write.mutate(async () => {
                const r = await fn();
                edit(undefined);
                setFlag(!!r.newConflicts.length);
                return "Saved " + r.decision.id;
              })
            }
          />
        )}
      </main>
    </div>
  );
}
function Health({ scope }: { scope: string }) {
  const q = useRead("getSpaceHealthScore", { spaceOrProject: scope });
  return (
    <Result q={q}>
      {(r) => (
        <p>
          Space health · {r.score} · {r.grade.replaceAll("_", " ")}
        </p>
      )}
    </Result>
  );
}

type Run = (fn: () => Promise<string>) => void;
function Detail({
  id,
  select,
  edit,
  run,
  compare,
}: {
  id: string;
  select: (id: string) => void;
  edit: (d: Draft) => void;
  run: Run;
  compare: () => void;
}) {
  const q = useRead("getDecision", { decisionId: id });
  const [reversing, setReversing] = useState(false);
  const graph = useRead("getDecisionContext", { decisionId: id });
  function act(action: T.TransitionAction, supersededById?: string) {
    run(async () => {
      await call("transitionDecision", {
        decisionId: id,
        action,
        supersededById,
      });
      return "Decision updated";
    });
  }
  return (
    <>
      <Result q={q}>
        {({ decision: d, supersedeChain, openConflicts }) => (
          <>
            <small>
              {id} · {d.status} · {d.topicName}
            </small>
            <h1>{d.title}</h1>
            <blockquote>{d.statement}</blockquote>
            <p>
              Decided by {d.decidedByAccountId} · {d.decidedOn}{" "}
              {d.reviewOn && " · Review " + d.reviewOn}
            </p>
            <div className="row">
              <button onClick={() => edit({ decision: d })}>Edit</button>
              {d.status === "proposed" && (
                <button onClick={() => act("confirm")}>Confirm decision</button>
              )}
              {(d.status === "stale" ||
                (d.status === "active" && !!d.staleReasons?.length)) && (
                <button onClick={() => act("mark_reviewed")}>
                  Mark reviewed
                </button>
              )}
              {!!openConflicts.length && (
                <button onClick={compare}>
                  Compare conflicts ({openConflicts.length})
                </button>
              )}
            </div>
            {["active", "stale"].includes(d.status) && (
              <details>
                <summary>Replace or reverse</summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    act("supersede", values(e.currentTarget)("replacement"));
                  }}
                >
                  <label>
                    Replacement decision ID
                    <input name="replacement" required pattern="QN-[0-9]+" />
                  </label>
                  <button>Supersede</button>
                </form>
                {reversing ? (
                  <div role="group" aria-label="Confirm reversal">
                    <p>Reverse {id}? This cannot be undone.</p>
                    <button onClick={() => setReversing(false)}>Cancel</button>
                    <button onClick={() => act("reverse")}>
                      Confirm reversal
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setReversing(true)}>
                    Reverse decision
                  </button>
                )}
              </details>
            )}
            <article>
              <h2>Why we decided</h2>
              {d.rationale || "No rationale recorded."}
              <h3>Alternatives</h3>
              {d.alternatives.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </article>
            <article>
              <h2>Sources</h2>
              {d.sources.map((s) =>
                s.accessRestricted ? (
                  <p key={s.id}>
                    🔒 Source excerpt hidden — you don’t have view permission on
                    the source page or work item.
                  </p>
                ) : (
                  <div key={s.id}>
                    <button className="link" onClick={() => open(s.url)}>
                      {s.title || s.type} ↗
                    </button>{" "}
                    {s.contentVersion && "Version " + s.contentVersion}
                    <p>{s.excerpt}</p>
                  </div>
                ),
              )}
            </article>
            <article>
              <h2>People and links</h2>
              {d.stakeholders.map((x) => (
                <p key={x.accountId}>
                  {x.displayName || x.accountId} · {x.role}
                </p>
              ))}
              {d.links.map((l) => (
                <p key={l.id}>
                  {l.relation} · {l.targetLabel || l.targetAri}
                </p>
              ))}
            </article>
            <article>
              <h2>History</h2>
              {supersedeChain.map((x) => (
                <button key={x.id} onClick={() => select(x.id)}>
                  {x.id} · {x.title}
                </button>
              ))}
              {d.history?.map((x) => (
                <p key={x.id}>
                  {x.action} · {x.actorAccountId} · {x.createdAt} {x.note}
                </p>
              ))}
            </article>
          </>
        )}
      </Result>
      {q.isSuccess && (
        <div className="pair">
          <article>
            <h2>Decider team</h2>
            <Result q={graph}>
              {(g) => (
                <>
                  {g.deciderTeam?.name || "No team found"}
                  {g.teamMembers.map((m) => (
                    <p key={m.accountId}>{m.displayName}</p>
                  ))}
                </>
              )}
            </Result>
          </article>
          <article>
            <h2>Impact</h2>
            <Result q={graph}>
              {(g) => (
                <>
                  {["Goals", "Projects", "Work items"].map((name, i) => (
                    <p key={name}>
                      {name} ·{" "}
                      {[
                        [...g.goals.map((x) => x.name)],
                        g.projects.map((x) => x.name),
                        g.workItems.map((x) => x.key + " " + x.summary),
                      ][i].join(", ") || "None linked"}
                    </p>
                  ))}
                </>
              )}
            </Result>
          </article>
        </div>
      )}
    </>
  );
}
function Conflict({ c, run }: { c: T.ConflictFlagDTO; run: Run }) {
  const [mode, setMode] =
    useState<T.ResolveConflictInput["resolution"]>("scope");
  const choices = [c.decisionA, c.decisionB];
  return (
    <article>
      <small>{c.severity} severity</small>
      <h2>{c.reason}</h2>
      <div className="pair">
        {choices.map((d) => (
          <blockquote key={d.id}>
            <strong>
              {d.id} · {d.title}
            </strong>
            <p>{d.statement}</p>
            {d.decidedByAccountId} · {d.decidedOn}
          </blockquote>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const get = values(e.currentTarget);
          run(async () => {
            await call("resolveConflict", {
              conflictId: c.id,
              resolution: mode,
              winningDecisionId: get("id") || undefined,
              scopedStatementUpdate: get("scope") || undefined,
              note: get("note"),
            });
            return "Conflict resolved";
          });
        }}
      >
        <label>
          Resolution
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
          >
            <option value="scope">Clarify scope</option>
            <option value="supersede">Supersede</option>
            <option value="dismiss">Dismiss</option>
          </select>
        </label>
        {mode !== "dismiss" && (
          <label>
            {mode === "scope" ? "Decision to clarify" : "Winning decision"}
            <select required name="id">
              <option value="">Choose a decision</option>
              {choices.map((d) => (
                <option key={d.id}>{d.id}</option>
              ))}
            </select>
          </label>
        )}
        {mode === "scope" && (
          <label>
            Clarified statement
            <textarea name="scope" required minLength={5} />
          </label>
        )}
        <label>
          Note
          <input name="note" />
        </label>
        <button className="primary">Resolve conflict</button>
      </form>
    </article>
  );
}
function Editor({
  draft,
  host,
  topics,
  error,
  busy,
  cancel,
  save,
}: {
  draft: Draft;
  host: Host;
  topics: UseQueryResult<{
    topics: T.TopicDTO[];
    templates: T.DecisionTemplateDTO[];
  }>;
  error: Problem | null;
  busy: boolean;
  cancel: () => void;
  save: (fn: () => Promise<T.RecordDecisionOutput>) => void;
}) {
  const { decision: d, suggestion: s } = draft;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [owner, setOwner] = useState(
    s?.proposedOwnerAccountId || d?.decidedByAccountId || host.accountId,
  );
  const people = useRead(
    "suggestStakeholders",
    { deciderAccountId: owner },
    !!owner,
  );
  const [excerpt, setExcerpt] = useState("");
  const [template, pick] = useState<T.DecisionTemplateDTO>();
  const [review, setReview] = useState(d?.reviewOn || "");
  function invalid(name: string) {
    return error?.field === name ? (
      <em role="alert">{message(error)}</em>
    ) : null;
  }
  return (
    <dialog
      ref={ref}
      aria-label="Decision form"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) cancel();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const get = values(e.currentTarget),
            data = new FormData(e.currentTarget);
          const common = {
            title: get("title"),
            statement: get("statement"),
            rationale: get("rationale"),
            alternatives: get("alternatives").split("\n").filter(Boolean),
            topicName: get("topicName") || undefined,
          };
          if (d) {
            save(async () => ({
              ...(await call("updateDecision", {
                decisionId: d.id,
                ...common,
                reviewOn: review || null,
              })),
              newConflicts: [],
            }));
            return;
          }
          const fields = {
            ...common,
            decidedByAccountId: owner,
            decidedOn: get("decidedOn"),
            reviewOn: review || undefined,
            spaceOrProject: get("space") || undefined,
            links: issueLinks(host.issueKey),
            stakeholders: people.data?.members
              .filter((m) => data.has("person-" + m.accountId))
              .map((m) => ({ ...m, role: "consulted" as const })),
          };
          save(() =>
            s
              ? call("confirmSuggestion", { ...fields, suggestionId: s.id })
              : call("recordDecision", {
                  ...fields,
                  supersedesId: get("supersedesId") || undefined,
                  source: {
                    type: host.issueKey
                      ? "jira_issue"
                      : host.pageId
                        ? "confluence_page"
                        : "manual",
                    url: host.url || get("url"),
                    contentAri: host.pageId,
                    title: host.issueKey || get("sourceTitle") || undefined,
                    excerpt: get("excerpt") || undefined,
                    contentVersion: get("version") || undefined,
                  },
                }),
          );
        }}
      >
        <h2>
          {d
            ? "Edit decision"
            : s
              ? "Confirm AI suggestion"
              : "Record a decision"}
        </h2>
        <fieldset disabled={busy}>
          <Result q={topics}>
            {(t) => (
              <>
                <label>
                  Template
                  <select
                    onChange={(e) => {
                      const v = t.templates.find(
                        (x) => x.id === e.target.value,
                      );
                      pick(v);
                      if (v)
                        setReview(
                          new Date(Date.now() + 86400000 * v.defaultReviewDays)
                            .toISOString()
                            .slice(0, 10),
                        );
                    }}
                  >
                    <option value="">Blank</option>
                    {t.templates.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </label>
                <datalist id="topics">
                  {t.topics.map((x) => (
                    <option key={x.id}>{x.name}</option>
                  ))}
                </datalist>
              </>
            )}
          </Result>
          <label>
            Title
            <input
              name="title"
              required
              minLength={3}
              defaultValue={d?.title || s?.proposedStatement.slice(0, 100)}
            />
            {invalid("title")}
          </label>
          <label>
            Decision
            <textarea
              name="statement"
              required
              minLength={5}
              defaultValue={d?.statement || s?.proposedStatement}
              placeholder={template?.prompts.statement}
            />
            {invalid("statement")}
          </label>
          <label>
            Why
            <textarea
              name="rationale"
              defaultValue={d?.rationale || s?.proposedRationale}
              placeholder={template?.prompts.rationale}
            />
          </label>
          <label>
            Alternatives, one per line
            <textarea
              name="alternatives"
              defaultValue={d?.alternatives.join("\n")}
              placeholder={template?.prompts.alternatives}
            />
          </label>
          <label>
            Topic
            <input list="topics" name="topicName" defaultValue={d?.topicName} />
          </label>
          <label>
            Review on
            <input
              type="date"
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
            {invalid("reviewOn")}
          </label>
          {!d && (
            <>
              <label>
                Decider account ID
                <input
                  required
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                />
                {invalid("decidedByAccountId")}
              </label>
              <label>
                Decided on
                <input
                  type="date"
                  name="decidedOn"
                  required
                  defaultValue={
                    s?.proposedDate || new Date().toISOString().slice(0, 10)
                  }
                />
                {invalid("decidedOn")}
              </label>
              <label>
                Space or project
                <input
                  name="space"
                  defaultValue={s?.spaceOrProject || host.scope}
                />
              </label>
              {!s && (
                <>
                  <label>
                    Source URL
                    <input
                      name="url"
                      type="url"
                      pattern="https://.+"
                      required
                      defaultValue={host.url}
                      readOnly={!!host.url}
                    />
                    {invalid("source.url")}
                  </label>
                  <label>
                    Source title
                    <input name="sourceTitle" defaultValue={host.issueKey} />
                  </label>
                  <label>
                    Source excerpt
                    <textarea
                      name="excerpt"
                      onChange={(e) => setExcerpt(e.target.value)}
                    />
                  </label>
                  <label>
                    Version
                    <input name="version" required={!!excerpt.trim()} />
                  </label>
                  <label>
                    Supersedes
                    <input name="supersedesId" placeholder="QN-…" />
                  </label>
                </>
              )}
              <h3>Consulted stakeholders</h3>
              {owner && (
                <Result q={people}>
                  {(p) =>
                    p.members.length
                      ? p.members.map((m) => (
                          <label key={m.accountId}>
                            <input
                              type="checkbox"
                              name={"person-" + m.accountId}
                            />
                            {m.displayName}
                          </label>
                        ))
                      : "No suggestions yet."
                  }
                </Result>
              )}
            </>
          )}
          {error && <p role="alert">{message(error)}</p>}
          <div className="row">
            <button type="button" onClick={cancel}>
              Cancel
            </button>
            <button className="primary">
              {busy
                ? "Saving…"
                : d
                  ? "Save changes"
                  : s
                    ? "Confirm suggestion"
                    : "Confirm decision"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
export function start(kind: "register-ui" | "panel-ui" | "byline-ui") {
  const root = createRoot(document.getElementById("root")!);
  async function load() {
    try {
      await view.theme.enable();
      const ctx = await view.getContext();
      const ext = ctx.extension;
      const issueKey =
        kind === "panel-ui" ? String(ext?.issue?.key ?? "") : undefined;
      const pageId =
        kind === "byline-ui" ? String(ext?.content?.id ?? "") : undefined;
      if (issueKey === "" || pageId === "" || !ctx.accountId) throw Error();
      const path = issueKey
        ? "/browse/" + encodeURIComponent(issueKey)
        : pageId
          ? ext?.space?.key
            ? "/wiki/spaces/" +
              encodeURIComponent(ext.space.key) +
              "/pages/" +
              encodeURIComponent(pageId)
            : "/wiki/pages/viewpage.action?pageId=" + encodeURIComponent(pageId)
          : "";
      const host = {
        accountId: ctx.accountId,
        issueKey,
        pageId,
        scope: ext?.space?.key || ext?.project?.key,
        url: path && ctx.siteUrl ? new URL(path, ctx.siteUrl).href : "",
      };
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <App host={host} />
        </QueryClientProvider>,
      );
    } catch {
      root.render(
        <button onClick={load}>Unable to load Atlassian context. Retry</button>,
      );
    }
  }
  void load();
}
