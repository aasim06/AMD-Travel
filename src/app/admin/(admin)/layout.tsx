import { cookies } from "next/headers";
import { ADMIN_TOKEN_COOKIE, verifyAdminSessionToken } from "@/lib/admin-session";
import AdminLayoutClient from "./AdminLayoutClient";
import RedirectToSignIn from "./RedirectToSignIn";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
  const session = await verifyAdminSessionToken(token);

  if (!session) {
    // Client-side same-origin replace avoids Next/Apache rewriting to http://localhost:3000
    return <RedirectToSignIn />;
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
