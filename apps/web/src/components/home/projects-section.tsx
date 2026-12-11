import { useQuery } from "@tanstack/react-query";
import { Projector } from "lucide-react";
import ProjectsBento from "@components/projects/projects-bento";
import { getProjects, type IProject } from "@lib/queries";

export default function ProjectsSection() {
  const { data: projects = [], isLoading: projectsLoading } = useQuery<
    IProject[]
  >({
    queryKey: ["projects"],
    queryFn: getProjects,
  });

  return (
    <div className="flex flex-col w-full">
      <div className="section-heading">
        <h2 className="flex gap-2 items-center text-xl font-extrabold tracking-tight">
          <Projector className="w-5 h-5" />
          Projects
        </h2>
      </div>
      <ProjectsBento projects={projects} isLoading={projectsLoading} />
    </div>
  );
}
