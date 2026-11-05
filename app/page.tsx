import Arena from "@/components/Arena";
import { chatGPTSignInPath, chatGPTSignOutPath } from "./chatgpt-auth";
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
        params.view === "profile" || params.view === "duel"
          ? params.view
          : "arena"
      }
      authPaths={{
        signIn: chatGPTSignInPath(returnTo),
        signOut: chatGPTSignOutPath("/?view=profile"),
      }}
    />
  );
}
