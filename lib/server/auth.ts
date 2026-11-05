// Compatibility names for the existing UI; identity now comes from a signed OAuth session.
import { auth } from "@/auth";
export async function getAccountUser() {
  if (!process.env.AUTH_SECRET) return null;
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    userId: session.user.id,
    email: session.user.email ?? "",
    fullName: session.user.name ?? null,
  };
}
export function accountSignInPath(returnTo: string) {
  return `/login?callbackUrl=${encodeURIComponent(returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/")}`;
}
export function accountSignOutPath(returnTo = "/") {
  return `/api/auth/signout?callbackUrl=${encodeURIComponent(returnTo)}`;
}
