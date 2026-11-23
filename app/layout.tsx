import type { Metadata } from "next";
import "./globals.css";
import "./responsive.css";
import "./home.css";
import "./motion.css";
import ActionMotion from "@/components/ActionMotion";
export const metadata: Metadata = {
  metadataBase: new URL("https://graph-wars-rouge.vercel.app"),
  title: "Graph Wars — Aprenda uma conexão de cada vez",
  description:
    "Aprenda Teoria dos Grafos com carreira por aulas, conquistas, elos diários e amigos. Pratique no seu ritmo ou dispute desafios em salas.",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <ActionMotion />
        {children}
      </body>
    </html>
  );
}
