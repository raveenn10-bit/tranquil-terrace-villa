import type { Viewport } from "next";
import { isDefaultPasswordInUse, isServerAdminAuthenticated } from "@/lib/admin-auth";
import AdminDashboard from "./admin-dashboard";
import AdminLoginForm from "./admin-login-form";



export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FDFBF7",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isServerAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm />;
  }

  return (
    <AdminDashboard
      live={true}
      defaultPassword={isDefaultPasswordInUse()}
      displayName="Admin"
      authHref="/api/admin/logout"
    />
  );
}
