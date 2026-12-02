import type { Metadata } from "next";

// Server-side metadata for the client-rendered /compare page (client components cannot export metadata).
export const metadata: Metadata = {
  title: "Comparar carros elétricos: autonomia real e fiabilidade",
  description: "Compare dois veículos elétricos lado a lado: autonomia real, problemas de bateria e mecânicos, com base em testes, fóruns de proprietários e dados oficiais.",
  alternates: { canonical: "/compare" },
  openGraph: { title: "Comparar carros elétricos: autonomia real e fiabilidade", description: "Compare dois veículos elétricos lado a lado: autonomia real, problemas de bateria e mecânicos, com base em testes, fóruns de proprietários e dados oficiais.", url: "/compare", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
