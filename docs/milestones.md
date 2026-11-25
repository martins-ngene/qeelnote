# Qeelnote: Milestones

![milestones](diagrams/qeelnote-5-milestones.png)


Team members set their own target dates. A milestone is done only when every exit criterion is ticked.


### M0: Setup, spikes & shared foundation

- **Owners:** All
- **Depends on:** nothing
- **Target date:** ________

**Exit criteria:**

- [ ] Dev site with Confluence + Jira; Northwind Travel spaces created (Marketing, Sales, Ops, Finance)
- [ ] Forge app deployed with a byline item and a Rovo agent saying hello
- [ ] Spike 1: TWG curated queries return the user's team, team members and goals from a resolver (asUser)
- [ ] Spike 2: register one persisted Cypher query (for example team → projects → work items); note the propagation delay in `docs/forge-facts.md`
- [ ] Spike 3: `graph:connector` EAP access: can we push a custom object? Is it visible in search? If no access, fallback decided
- [ ] Spike 4: Forge LLM enabled on the app; one Haiku call works; cost recorded
- [ ] Repo, lanes, `AGENTS.md`, docs skeletons; agents connected to the Forge MCP Server
- [ ] qeelnote.xyz purchased; DNS on Cloudflare

### M1: Registry, capture & data contract

- **Owners:** BE (lead), FE (contract review)
- **Depends on:** M0
- **Target date:** ________

**Exit criteria:**

- [ ] `docs/data-contract.md` v1 frozen and signed off by FE
- [ ] Decision CRUD + status machine + sources + links, with tests
- [ ] Rovo actions `search-decisions`, `get-decision`, `log-decision` working
- [ ] Scanner + extractor produce suggestions on seeded content
- [ ] Seed script creates Northwind content with at least 10 real decisions hidden in pages and 1 planted contradiction

### M2: Core UI

- **Owners:** DS (M2a), FE (M2b)
- **Depends on:** M0 for design; M1's contract for build
- **Target date (design):** ________   **Target date (build):** ________

**Exit criteria:**

- [ ] DS: S1, S2, S3, S5, S6, S7 designed with all states; templates designed
- [ ] FE: Register, Detail, Inbox, Record modal, byline item, issue panel working against real resolvers
- [ ] Accessibility pass

### M3: End-to-end working flow (the most important milestone)

- **Owners:** All
- **Depends on:** M1 + M2
- **Target date:** ________

**Exit criteria:**

- [ ] Publish a page → scanner suggests a decision → confirm in inbox → appears in register and byline
- [ ] Record a decision from a Jira work item → visible in the issue panel
- [ ] Ask Qeelnote answers a "why" question with the decision ID, source link and decider
- [ ] Planted contradiction is flagged and resolvable
- [ ] Rough demo recording as a safety net

### M4: Teamwork Graph depth (bonus) & differentiators

- **Owners:** BE + FE
- **Depends on:** M3
- **Target date:** ________

**Exit criteria:**

- [ ] Decision Detail shows TWG context: decider's team, stakeholders, goals and projects, work items
- [ ] Stakeholder suggestions in the Record modal come from TWG
- [ ] TWG connector pushes confirmed decisions (or the fallback is documented and the read-side depth is increased)
- [ ] Staleness rules + Stale tab
- [ ] Weekly digest page generated for one space
- [ ] Settings page with budget meter

### M5: Polish, QA & install link

- **Owners:** All
- **Depends on:** M4
- **Target date:** ________

**Exit criteria:**

- [ ] QA checklist (section 14) passed
- [ ] Installation link tested on a fresh site by someone who didn't build the app
- [ ] LLM budget guard set to a safe default for judges' testing
- [ ] Production deploy

### M6: Video, landing page & submission

- **Owners:** DS (video), BE (Devpost), FE (landing)
- **Depends on:** M5
- **Target date:** ________ (before Dec 22, 12:00 PM PT)

**Exit criteria:**

- [ ] Video under 5 minutes, public on YouTube, clearly shows the Teamwork Graph read **and** write
- [ ] qeelnote.xyz live with pronunciation, video, install link, docs, privacy, support
- [ ] Devpost complete and submitted at least 24 hours early

---

