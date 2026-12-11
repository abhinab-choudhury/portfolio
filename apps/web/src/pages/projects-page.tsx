import { Link } from "react-router-dom";
import { useSeo } from "@lib/seo";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getProjects } from "@lib/queries";
import PageShell from "@components/common/page-shell";
import ProjectsBento from "@components/projects/projects-bento";

export function ProjectsPage() {
  const {
    data = [],
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["projects"], queryFn: getProjects });
  useSeo({
    title: "Projects · Abhinab Choudhury",
    description:
      "All projects by Abhinab Choudhury — web apps, AI tools, games, and open-source experiments.",
    path: "/project",
  });
  return (
    <PageShell>
      <Link className="text-link" to="/">
        <ArrowLeft size={14} aria-hidden="true" /> Home
      </Link>
      <div className="section-heading mt-4">
        <h1>All projects</h1>
        <span className="font-mono text-xs">{data.length} projects</span>
      </div>
      {isError ? (
        <p role="alert" className="py-6">
          Couldn’t load projects.{" "}
          <button className="underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : (
        <ProjectsBento projects={data} isLoading={isPending} showAll />
      )}
    </PageShell>
  );
}
