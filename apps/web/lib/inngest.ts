import { Inngest } from "inngest";

// Create a client to send events
export const inngest = new Inngest({
  id: "rag-web-client",
  eventKey: process.env.NEXT_PUBLIC_INNGEST_EVENT_KEY,
});
