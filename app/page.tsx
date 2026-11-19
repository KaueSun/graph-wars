import Arena from "@/components/Arena";
import { accountSignInPath, accountSignOutPath } from "@/lib/server/auth";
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
      initialView={
        params.view === "profile" ||
        params.view === "duel" ||
        params.view === "learn" ||
        params.view === "ranking"
          ? params.view
          : "arena"
      }
      authPaths={{
        signIn: accountSignInPath(returnTo),
        signOut: accountSignOutPath("/?view=profile"),
      }}
    />
  );
}
