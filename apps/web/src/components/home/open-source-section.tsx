import { useQuery } from "@tanstack/react-query";
import { GitMerge } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getOpenSourceContributions, type IOpenSource } from "@lib/queries";

export default function OpenSourceSection() {
  const { data: openSourceContributions = [], isLoading: openSourceLoading } =
    useQuery<IOpenSource[]>({
      queryKey: ["openSource"],
      queryFn: getOpenSourceContributions,
      refetchInterval: 60_000,
    });

  const orgGroups = useMemo(() => {
    const groups: Record<
      string,
      Record<string, typeof openSourceContributions>
    > = {};
    for (const contribution of openSourceContributions) {
      const org =
        contribution.org_name ||
        (contribution.project_name.includes("/")
          ? contribution.project_name.split("/")[0]
          : contribution.project_name);
      const projectKey = contribution.project_name;
      if (!groups[org]) groups[org] = {};
      if (!groups[org][projectKey]) groups[org][projectKey] = [];
      groups[org][projectKey].push(contribution);
    }
    return groups;
  }, [openSourceContributions]);

  const orgNames = useMemo(() => Object.keys(orgGroups), [orgGroups]);
  const [selectedOrg, setSelectedOrg] = useState("");

  useEffect(() => {
    if (orgNames.length > 0 && !selectedOrg) {
      setSelectedOrg(orgNames[0]);
    } else if (orgNames.length === 0) {
      setSelectedOrg("");
    } else if (selectedOrg && !orgNames.includes(selectedOrg)) {
      setSelectedOrg(orgNames[0]);
    }
  }, [orgNames, selectedOrg]);

  if (openSourceContributions.length === 0) return null;

  return (
    <section aria-labelledby="open-source-heading" className="w-full mt-6">
      <div className="section-heading">
        <h2
          id="open-source-heading"
          className="flex items-center gap-2 text-xl font-extrabold tracking-tight"
        >
          <GitMerge className="size-5 shrink-0" aria-hidden="true" />
          Open Source
        </h2>
      </div>
      <div className="my-4">
        <div
          aria-label="Filter contributions by organization"
          className="mb-3 flex gap-2 overflow-x-auto pb-2"
        >
          {orgNames.map((orgName) => (
            <button
              key={orgName}
              onClick={() => setSelectedOrg(orgName)}
              aria-pressed={selectedOrg === orgName}
              className={`border border-dashed border-border px-3 py-1.5 font-mono text-xs font-bold whitespace-nowrap transition-colors flex-shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selectedOrg === orgName
                  ? "bg-foreground text-background"
                  : "bg-background text-foreground hover:bg-muted"
              }`}
            >
              {orgName}
            </button>
          ))}
        </div>
        {selectedOrg && orgGroups[selectedOrg] && (
          <div className="flex flex-col gap-3">
            {openSourceLoading ? (
              <div className="py-2 text-xs text-muted-foreground">
                Loading...
              </div>
            ) : (
              Object.entries(orgGroups[selectedOrg]).map(
                ([projectName, contributions]) => (
                  <div
                    key={projectName}
                    className="brutalist-card min-w-0 bg-background"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-dashed border-border px-3 py-2.5">
                      <a
                        href={
                          contributions[0]?.repo_url ||
                          (contributions[0]?.project_name.includes("/")
                            ? `https://github.com/${contributions[0]?.project_name}`
                            : `https://github.com/${selectedOrg}/${contributions[0]?.project_name}`)
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 wrap-break-word font-mono text-sm font-bold hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {contributions[0]?.project_name || projectName}
                      </a>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {contributions.length}{" "}
                        {contributions.length === 1 ? "PR" : "PRs"}
                      </span>
                    </div>
                    <div className="mx-3 divide-y divide-dashed divide-border">
                      {contributions.map((contribution) => (
                        <div
                          key={contribution._id}
                          className="flex items-start justify-between gap-3 py-2.5 transition-colors hover:bg-foreground/[0.025]"
                        >
                          <a
                            href={contribution.pr_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 flex-1 wrap-break-word font-mono text-xs leading-relaxed text-foreground hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            {contribution.pinned && (
                              <span className="mr-2 text-muted-foreground">
                                Featured ·
                              </span>
                            )}
                            {contribution.pr_title}
                          </a>
                          <span
                            className={`mt-0.5 border border-dashed border-current px-1.5 py-0.5 font-mono text-[10px] font-medium flex-shrink-0 ${
                              contribution.status === "merged"
                                ? "text-purple-700 dark:text-purple-400"
                                : contribution.status === "open"
                                  ? "text-green-700 dark:text-green-400"
                                  : contribution.status === "in_progress"
                                    ? "text-amber-700 dark:text-amber-400"
                                    : "text-red-700 dark:text-red-400"
                            }`}
                          >
                            {contribution.status === "in_progress"
                              ? "WIP"
                              : contribution.status === "merged"
                                ? "Merged"
                                : contribution.status === "open"
                                  ? "Open"
                                  : "Closed"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
