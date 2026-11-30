import { createFileRoute, redirect } from "@tanstack/react-router";

// The old static consent mock is replaced by the per-booking access code on My bookings.
export const Route = createFileRoute("/consent")({
  beforeLoad: () => {
    throw redirect({ to: "/bookings", replace: true });
  },
});
