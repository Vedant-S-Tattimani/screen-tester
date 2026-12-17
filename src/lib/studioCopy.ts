import { useMessages } from "next-intl";
import { useMemo } from "react";
import { copyFor } from "./studioText";
export function useCopy() {
  const messages = useMessages();
  return useMemo(() => copyFor(messages), [messages]);
}
