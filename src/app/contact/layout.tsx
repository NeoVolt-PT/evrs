import type { Metadata } from "next";

// Server-side metadata for the client-rendered /contact page (client components cannot export metadata).
export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacte o EVRS by NeoVolt-PT: sugestões, parcerias ou pedidos de remoção de publicações (apenas pelo autor do conteúdo original).",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contacto", description: "Contacte o EVRS by NeoVolt-PT: sugestões, parcerias ou pedidos de remoção de publicações (apenas pelo autor do conteúdo original).", url: "/contact", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
