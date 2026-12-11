export function socialIcon(name: string, url: string): string {
  const s = `${name} ${url}`.toLowerCase();
  if (s.includes("github")) return "[gh]";
  if (s.includes("linkedin")) return "[in]";
  const n = name.trim().toLowerCase();
  if (n === "tw" || n === "x" || s.includes("twitter") || s.includes("x.com"))
    return "[tw]";
  if (s.includes("hashnode")) return "[hn]";
  if (s.includes("mailto:") || s.includes("mail") || s.includes("email"))
    return "[mail]";
  if (s.includes("mastodon")) return "[mstd]";
  if (s.includes("instagram")) return "[ig]";
  if (s.includes("youtube")) return "[yt]";
  if (s.includes("telegram")) return "[tg]";
  if (s.includes("discord")) return "[dc]";
  return "[@]";
}
