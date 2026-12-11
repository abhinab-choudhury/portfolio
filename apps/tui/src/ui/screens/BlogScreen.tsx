import { ListScreen, type ScreenProps } from "./ListScreen";

export function BlogScreen(props: ScreenProps) {
  return <ListScreen screen="blog" {...props} />;
}
