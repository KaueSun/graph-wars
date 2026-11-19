import PublicProfile from "@/components/PublicProfile";
export const metadata = {
  title: "Perfil do jogador — Graph Wars",
  robots: { index: false, follow: false },
};
export default async function PlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicProfile publicId={id} />;
}
