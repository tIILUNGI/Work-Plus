import { Link, Navigate } from "react-router-dom";
import { useAuthStore } from "../stores/auth";
import { getAccess } from "../lib/access";
import { useT } from "../i18n";
import { ShieldX } from "lucide-react";

type AccessKey = "company" | "companySetup" | "members" | "communication" | "chat" | "reports" | "ai";

export function RequireAccess({ allow, children }: { allow: AccessKey; children: JSX.Element }) {
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const loading = useAuthStore((s) => s.loading);
  const { t } = useT();
  const access = getAccess(ws);

  if (loading) return <div className="h-40" />;
  if (!ws) return <Navigate to="/app/dashboard" replace />;

  const ok =
    allow === "company" ? access.canSeeCompany :
    allow === "companySetup" ? access.canConfigureCompany :
    allow === "members" ? access.canSeeMembers :
    allow === "communication" ? access.canSeeCommunication :
    allow === "chat" ? access.canSeeChat :
    allow === "reports" ? access.canSeeReports :
    allow === "ai" ? access.canSeeAi : true;

  if (ok) return children;

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-300">
          <ShieldX size={22} />
        </div>
        <h2 className="text-lg font-semibold text-white">{t("access.deniedTitle")}</h2>
        <p className="mt-2 text-sm text-white/45">{t("access.deniedDesc")}</p>
        <Link to="/app/dashboard" className="btn-primary mt-5 inline-flex">{t("access.back")}</Link>
      </div>
    </div>
  );
}
