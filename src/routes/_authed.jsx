import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import Layout from "@/components/Layout";
import PinLock from "@/components/PinLock";
import { ensureSeed } from "@/lib/seed";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  useEffect(() => {
    ensureSeed();
  }, []);

  return (
    <Layout>
      <PinLock>
        <Outlet />
      </PinLock>
    </Layout>
  );
}