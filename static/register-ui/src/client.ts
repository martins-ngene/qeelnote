import { invoke, router } from "@forge/bridge";
import { useQuery } from "@tanstack/react-query";
import type * as T from "../../../src/registry/types";
type Decision = { decision: T.DecisionDTO };
type Contract = {
  listDecisions: [T.ListDecisionsInput, T.ListDecisionsOutput];
  getDecision: [T.GetDecisionInput, T.GetDecisionOutput];
  getDecisionContext: [T.GetDecisionInput, T.DecisionGraphContextDTO];
  listTopicsAndTemplates: [
    {},
    { topics: T.TopicDTO[]; templates: T.DecisionTemplateDTO[] },
  ];
  getPageDecisionsSummary: [
    T.GetPageDecisionsSummaryInput,
    T.GetPageDecisionsSummaryOutput,
  ];
  getIssueDecisions: [T.GetIssueDecisionsInput, { decisions: T.DecisionDTO[] }];
  suggestStakeholders: [
    T.SuggestStakeholdersInput,
    T.SuggestStakeholdersOutput,
  ];
  listSuggestions: [T.ListSuggestionsInput, T.ListSuggestionsOutput];
  listConflicts: [T.ListConflictsInput, { items: T.ConflictFlagDTO[] }];
  getSettings: [{}, T.SettingsDTO];
  recordDecision: [T.RecordDecisionInput, T.RecordDecisionOutput];
  confirmSuggestion: [T.ConfirmSuggestionInput, T.RecordDecisionOutput];
  updateDecision: [T.UpdateDecisionInput, Decision];
  transitionDecision: [T.TransitionDecisionInput, Decision];
  dismissSuggestions: [T.DismissSuggestionsInput, { dismissedCount: number }];
  resolveConflict: [T.ResolveConflictInput, { conflict: T.ConflictFlagDTO }];
  updateSettings: [T.UpdateSettingsInput, { savedAt: string }];
  triggerManualScan: [T.TriggerManualScanInput, T.TriggerManualScanOutput];
  generateWeeklyDigest: [
    T.GenerateWeeklyDigestInput,
    T.GenerateWeeklyDigestOutput,
  ];
  exportDecisionsCsv: [T.ExportDecisionsCsvInput, T.ExportDecisionsCsvOutput];
  getSpaceHealthScore: [{ spaceOrProject: string }, T.SpaceHealthScoreDTO];
};
export async function call<K extends keyof Contract>(
  key: K,
  input: Contract[K][0],
): Promise<Contract[K][1]> {
  const response = await invoke<T.ResolverEnvelope<Contract[K][1]>>(
    key,
    input as Record<string, unknown>,
  );
  const result = "body" in response ? response.body : response;
  if (!result.ok)
    throw Object.assign(new Error(result.error.message), result.error);
  return result.data;
}
export function useRead<K extends keyof Contract>(
  key: K,
  input: Contract[K][0],
  enabled = true,
) {
  return useQuery({
    queryKey: [key, input],
    queryFn: () => call(key, input),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
export function open(url: string) {
  if (/^https:\/\//i.test(url)) void router.open(url);
}
export type Host = {
  accountId: string;
  pageId?: string;
  issueKey?: string;
  scope?: string;
  url: string;
};
export function issueLinks(
  key?: string,
): T.RecordDecisionLinkInput[] | undefined {
  return key
    ? [
        {
          targetType: "work_item",
          targetAri: key,
          targetLabel: key,
          relation: "affects",
        },
      ]
    : undefined;
}
export function values(form: HTMLFormElement) {
  const data = new FormData(form);
  return (key: string) => String(data.get(key) ?? "").trim();
}
export const split = (s: string) =>
  s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
