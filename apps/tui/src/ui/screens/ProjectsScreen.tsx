import { ListScreen, type ScreenProps } from "./ListScreen";

export function ProjectsScreen(props: ScreenProps) {
  return <ListScreen screen="projects" {...props} />;
}
