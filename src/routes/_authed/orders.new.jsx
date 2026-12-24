import { createFileRoute } from "@tanstack/react-router";
import NewOrderWizard from "@/components/NewOrderWizard";

export const Route = createFileRoute("/_authed/orders/new")({
  component: () => <NewOrderWizard />,
});