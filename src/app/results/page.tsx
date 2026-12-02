import type { Metadata } from "next";
import { cache } from "react";
import ResultsClient from "./ResultsClient";
import { supabase } from "@/lib/supabase";
import { getCanonicalVehicleKey, normalizeVehicleIdentity } from "@/lib/validBrands";

const BASE_URL = "https://www.neovolt.app";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

interface ResolvedVehicle {
  brand: string;
  model: string;
  isIncentives: boolean;
  /** true when the page has real content (brand/model exists in the database) and may be indexed */
  indexable: boolean;
  canonicalPath: string;
}

function firstParam(value: string | string[] | undefined): string {
  if (typeof value === "string") return value;
  return Array.isArray(value) ? value[0] ?? "" : "";
}

/** Query-string values end up in <title>/JSON-LD: strip control chars and angle brackets, cap length. */
function sanitize(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Resolves the vehicle once per request (shared by generateMetadata and the page). */
const resolveVehicle = cache(async (rawBrand: string, rawModel: string): Promise<ResolvedVehicle> => {
  const brandIn = sanitize(rawBrand);
  const modelIn = sanitize(rawModel);

  if (brandIn.toLowerCase() === "incentives") {
    const params = new URLSearchParams({ brand: "Incentives", ...(modelIn ? { model: modelIn } : {}) });
    return { brand: "Incentives", model: modelIn, isIncentives: true, indexable: !modelIn, canonicalPath: `/results?${params}` };
  }

  const { brand, model } = normalizeVehicleIdentity(brandIn, modelIn);
  const params = new URLSearchParams({ brand, ...(model ? { model } : {}) });
  const canonicalPath = `/results?${params}`;
  if (!brand) return { brand, model, isIncentives: false, indexable: false, canonicalPath: "/" };

  try {
    const { data, error } = await supabase
      .from("vehicles")
      .select("brand, model")
      .ilike("brand", escapeIlike(brand))
      .limit(500);
    if (error) throw error;
    const rows = (data || []) as { brand: string; model: string }[];
    const targetKey = getCanonicalVehicleKey(brand, model);
    const exists = model
      ? rows.some((v) => getCanonicalVehicleKey(v.brand, v.model) === targetKey)
      : rows.length > 0;
    return { brand, model, isIncentives: false, indexable: exists, canonicalPath };
  } catch (err) {
    // Never de-index real pages because of a transient database error.
    console.warn("[results metadata] vehicle lookup failed, keeping page indexable:", err);
    return { brand, model, isIncentives: false, indexable: true, canonicalPath };
  }
});

async function fromSearchParams(searchParams: SearchParams): Promise<ResolvedVehicle> {
  const sp = await searchParams;
  return resolveVehicle(firstParam(sp.brand), firstParam(sp.model));
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const v = await fromSearchParams(searchParams);
  const vehicle = [v.brand, v.model].filter(Boolean).join(" ");

  let title: string;
  let description: string;
  if (v.isIncentives) {
    title = "Apoios e incentivos a carros elétricos por país (EV incentives)";
    description =
      "Apoios, descontos, isenções fiscais e incentivos à compra de veículos elétricos em Portugal, Europa, EUA, Brasil e outros países, com estado ativo ou expirado.";
  } else if (v.model) {
    title = `${vehicle}: autonomia real, bateria e fiabilidade`;
    description = `Relatos reais de autonomia, saúde da bateria, avarias mecânicas e recalls do ${vehicle}, agregados de testes, fóruns de proprietários e dados oficiais NHTSA. Real-world range & reliability of the ${vehicle}.`;
  } else if (v.brand) {
    title = `${v.brand}: autonomia real e fiabilidade dos modelos elétricos`;
    description = `Compare a autonomia real, problemas de bateria e fiabilidade de todos os modelos elétricos ${v.brand}, com base em testes, fóruns de proprietários e dados oficiais.`;
  } else {
    title = "Pesquisa de veículos elétricos";
    description = "Pesquise autonomia real e fiabilidade de veículos elétricos.";
  }

  return {
    title,
    description,
    alternates: { canonical: v.canonicalPath },
    openGraph: { title, description, url: v.canonicalPath, type: "website" },
    twitter: { title, description },
    robots: v.indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" } }
      : { index: false, follow: true },
  };
}

/** Serialises JSON-LD safely: "<" is escaped so user-influenced values can never close the <script>. */
function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  const v = await fromSearchParams(searchParams);

  const crumbs: { name: string; path: string }[] = [{ name: "EVRS", path: "/" }];
  if (v.isIncentives) {
    crumbs.push({ name: "Apoios e Incentivos", path: "/results?brand=Incentives" });
  } else if (v.brand) {
    crumbs.push({ name: v.brand, path: `/results?${new URLSearchParams({ brand: v.brand })}` });
    if (v.model) crumbs.push({ name: `${v.brand} ${v.model}`, path: v.canonicalPath });
  }

  const breadcrumbs =
    v.indexable && crumbs.length > 1
      ? {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item: `${BASE_URL}${c.path}`,
          })),
        }
      : null;

  return (
    <>
      {breadcrumbs && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />}
      <ResultsClient />
    </>
  );
}
