import { createFileRoute, redirect } from "@tanstack/react-router";

// The old single reminder mock is replaced by the real Today screen.
export const Route = createFileRoute("/reminder")({
  beforeLoad: () => {
    throw redirect({ to: "/reminders", replace: true });
  },
});
