import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Graph Wars — Pense. Conecte. Conquiste.",
  description:
    "Seis modos de Teoria dos Grafos, duelos por convite e login opcional. Jogue como convidado ou conecte sua conta ChatGPT.",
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
