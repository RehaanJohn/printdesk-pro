import { createFileRoute } from "@tanstack/react-router";
import { InstagramPage } from "@/pages/InstagramPage";

export const Route = createFileRoute("/instagram")({
  component: InstagramPage,
});
