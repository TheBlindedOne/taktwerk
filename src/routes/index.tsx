import { createFileRoute } from "@tanstack/react-router";
import { Taktwerk } from "@/components/taktwerk/app";

export const Route = createFileRoute("/")({
  component: Taktwerk,
});
