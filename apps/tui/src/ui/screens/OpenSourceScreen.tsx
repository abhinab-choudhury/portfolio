import { ListScreen, type ScreenProps } from "./ListScreen";

export function OpenSourceScreen(props: ScreenProps) {
  return <ListScreen screen="opensource" {...props} />;
}
