import type { InngestEvents } from "@repo/inngest-types";
import { Inngest } from "inngest";

// Create a client to send events
export const inngest = new Inngest<InngestEvents>({
  id: "rag-web-client",
  eventKey: process.env.NEXT_PUBLIC_INNGEST_EVENT_KEY,
});
