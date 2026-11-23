import Arena from "@/components/Arena";
import { accountSignInPath, accountSignOutPath } from "@/lib/server/auth";
import { initialPage } from "@/lib/navigation";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ room?: string; view?: string }>;
}) {
  const params = await searchParams;
  const room = params.room;
  const returnTo =
    typeof room === "string" && /^[A-Z2-9]{8}$/.test(room)
      ? `/?view=duel&room=${room}`
      : "/?view=profile";
  return (
    <Arena
      initialView={initialPage(params.view)}
      authPaths={{
        signIn: accountSignInPath(returnTo),
        signOut: accountSignOutPath("/?view=profile"),
      }}
    />
  );
}
