import { labTools } from "@/data/lab";
import keys from "./studioKeys.json";
const ids = new Map(keys.map((text, i) => [text, "s" + i]));
export function copyFor(messages: Record<string, unknown>) {
  const dictionary = messages.Studio as Record<string, string> | undefined;
  return (text: string) => dictionary?.[ids.get(text) ?? ""] || text;
}
export function localTools(messages: Record<string, unknown>) {
  const t = copyFor(messages);
  return labTools.map((x) => ({
    ...x,
    title: t(x.title),
    description: t(x.description),
  }));
}
