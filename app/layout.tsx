import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Graph Wars — Pense. Conecte. Conquiste.",
  description:
    "Domine a Teoria dos Grafos em desafios interativos de caminho mínimo, árvore geradora mínima e coloração.",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
