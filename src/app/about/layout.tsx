import type { Metadata } from "next";

// Server-side metadata for the client-rendered /about page (client components cannot export metadata).
export const metadata: Metadata = {
  title: "Sobre o EVRS e o autor",
  description: "Quem criou o EVRS, como funciona a agregação de relatos reais de autonomia e fiabilidade de veículos elétricos, metodologia e perguntas frequentes.",
  alternates: { canonical: "/about" },
  openGraph: { title: "Sobre o EVRS e o autor", description: "Quem criou o EVRS, como funciona a agregação de relatos reais de autonomia e fiabilidade de veículos elétricos, metodologia e perguntas frequentes.", url: "/about", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
