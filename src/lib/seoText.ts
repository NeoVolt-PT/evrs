/** Localised <title>/<meta description> texts for server-rendered metadata (5 languages). */
import type { Locale } from "@/lib/i18nRoutes";

interface SeoDictionary {
  siteTitle: string;
  siteDescription: string;
  aboutTitle: string;
  aboutDescription: string;
  compareTitle: string;
  compareDescription: string;
  contactTitle: string;
  contactDescription: string;
  incentivesTitle: string;
  incentivesDescription: string;
  incentivesCountryTitle: (country: string) => string;
  vehicleTitle: (vehicle: string) => string;
  vehicleDescription: (vehicle: string) => string;
  brandTitle: (brand: string) => string;
  brandDescription: (brand: string) => string;
  notFoundTitle: string;
}

export const SEO_TEXT: Record<Locale, SeoDictionary> = {
  pt: {
    siteTitle: "EVRS | Autonomia real e fiabilidade de carros elétricos",
    siteDescription:
      "Compare a autonomia real, a saúde da bateria, avarias e recalls de carros elétricos com base em testes, fóruns de proprietários e dados oficiais NHTSA.",
    aboutTitle: "Sobre o EVRS e o autor",
    aboutDescription: "Quem criou o EVRS, como funciona a agregação de relatos reais de autonomia e fiabilidade de veículos elétricos e a metodologia.",
    compareTitle: "Comparar carros elétricos: autonomia real e fiabilidade",
    compareDescription: "Compare dois veículos elétricos lado a lado: autonomia real e problemas de bateria e mecânicos.",
    contactTitle: "Contacto",
    contactDescription: "Contacte o EVRS: sugestões, parcerias ou pedidos de remoção de publicações (apenas pelo autor do conteúdo original).",
    incentivesTitle: "Apoios e incentivos a carros elétricos por país",
    incentivesDescription: "Apoios, descontos, isenções fiscais e incentivos à compra de veículos elétricos em Portugal, Europa, EUA, Brasil e outros países.",
    incentivesCountryTitle: (c) => `Apoios e incentivos a carros elétricos: ${c}`,
    vehicleTitle: (v) => `${v}: autonomia real, bateria e fiabilidade`,
    vehicleDescription: (v) => `Relatos reais de autonomia, saúde da bateria, avarias e recalls do ${v}, de testes, fóruns de proprietários e dados oficiais.`,
    brandTitle: (b) => `${b}: autonomia real e fiabilidade dos modelos elétricos`,
    brandDescription: (b) => `Autonomia real, problemas de bateria e fiabilidade de todos os modelos elétricos ${b}.`,
    notFoundTitle: "Página não encontrada",
  },
  en: {
    siteTitle: "EVRS | Electric car real-world range & reliability",
    siteDescription:
      "Compare real-world EV range, battery health, faults and recalls from road tests, owner forums and official NHTSA data.",
    aboutTitle: "About EVRS and the author",
    aboutDescription: "Who built EVRS, how real-world EV range and reliability reports are aggregated, and the methodology.",
    compareTitle: "Compare electric cars: real range and reliability",
    compareDescription: "Compare two electric vehicles side by side: real-world range, battery and mechanical issues.",
    contactTitle: "Contact",
    contactDescription: "Contact EVRS: suggestions, partnerships or publication removal requests (original author only).",
    incentivesTitle: "Electric car incentives and subsidies by country",
    incentivesDescription: "EV purchase incentives, tax exemptions, rebates and subsidies in Portugal, Europe, the US, Brazil and more.",
    incentivesCountryTitle: (c) => `Electric car incentives: ${c}`,
    vehicleTitle: (v) => `${v}: real-world range, battery & reliability`,
    vehicleDescription: (v) => `Real-world range, battery health, faults and recalls of the ${v} from road tests, owner forums and official data.`,
    brandTitle: (b) => `${b}: real-world range & reliability of every EV model`,
    brandDescription: (b) => `Real-world range, battery issues and reliability of every ${b} electric model.`,
    notFoundTitle: "Page not found",
  },
  fr: {
    siteTitle: "EVRS | Autonomie réelle et fiabilité des voitures électriques",
    siteDescription:
      "Comparez l'autonomie réelle, la santé de la batterie, les pannes et les rappels des voitures électriques : essais, forums de propriétaires et données officielles.",
    aboutTitle: "À propos d'EVRS et de l'auteur",
    aboutDescription: "Qui a créé EVRS, comment les rapports réels d'autonomie et de fiabilité sont agrégés, et la méthodologie.",
    compareTitle: "Comparer des voitures électriques : autonomie réelle et fiabilité",
    compareDescription: "Comparez deux véhicules électriques côte à côte : autonomie réelle, problèmes de batterie et mécaniques.",
    contactTitle: "Contact",
    contactDescription: "Contactez EVRS : suggestions, partenariats ou demandes de suppression (uniquement par l'auteur du contenu original).",
    incentivesTitle: "Aides et incitations pour voitures électriques par pays",
    incentivesDescription: "Aides à l'achat, exonérations fiscales, primes et subventions pour véhicules électriques en Europe, aux États-Unis, au Brésil et ailleurs.",
    incentivesCountryTitle: (c) => `Aides pour voitures électriques : ${c}`,
    vehicleTitle: (v) => `${v} : autonomie réelle, batterie et fiabilité`,
    vehicleDescription: (v) => `Autonomie réelle, santé de la batterie, pannes et rappels de la ${v} : essais, forums de propriétaires et données officielles.`,
    brandTitle: (b) => `${b} : autonomie réelle et fiabilité de tous les modèles électriques`,
    brandDescription: (b) => `Autonomie réelle, problèmes de batterie et fiabilité de tous les modèles électriques ${b}.`,
    notFoundTitle: "Page introuvable",
  },
  es: {
    siteTitle: "EVRS | Autonomía real y fiabilidad de coches eléctricos",
    siteDescription:
      "Compare la autonomía real, la salud de la batería, averías y llamadas a revisión de coches eléctricos: pruebas, foros de propietarios y datos oficiales.",
    aboutTitle: "Sobre EVRS y el autor",
    aboutDescription: "Quién creó EVRS, cómo se agregan los informes reales de autonomía y fiabilidad, y la metodología.",
    compareTitle: "Comparar coches eléctricos: autonomía real y fiabilidad",
    compareDescription: "Compare dos vehículos eléctricos lado a lado: autonomía real y problemas de batería y mecánicos.",
    contactTitle: "Contacto",
    contactDescription: "Contacte con EVRS: sugerencias, colaboraciones o solicitudes de eliminación (solo por el autor del contenido original).",
    incentivesTitle: "Ayudas e incentivos para coches eléctricos por país",
    incentivesDescription: "Ayudas a la compra, exenciones fiscales, descuentos y subvenciones para vehículos eléctricos en España, Europa, EE. UU., Brasil y más.",
    incentivesCountryTitle: (c) => `Ayudas para coches eléctricos: ${c}`,
    vehicleTitle: (v) => `${v}: autonomía real, batería y fiabilidad`,
    vehicleDescription: (v) => `Autonomía real, salud de la batería, averías y llamadas a revisión del ${v}: pruebas, foros de propietarios y datos oficiales.`,
    brandTitle: (b) => `${b}: autonomía real y fiabilidad de todos los modelos eléctricos`,
    brandDescription: (b) => `Autonomía real, problemas de batería y fiabilidad de todos los modelos eléctricos de ${b}.`,
    notFoundTitle: "Página no encontrada",
  },
  de: {
    siteTitle: "EVRS | Reale Reichweite und Zuverlässigkeit von Elektroautos",
    siteDescription:
      "Vergleichen Sie reale Reichweite, Batteriezustand, Defekte und Rückrufe von Elektroautos: Tests, Besitzerforen und offizielle Daten.",
    aboutTitle: "Über EVRS und den Autor",
    aboutDescription: "Wer EVRS entwickelt hat, wie reale Reichweiten- und Zuverlässigkeitsberichte zusammengeführt werden, und die Methodik.",
    compareTitle: "Elektroautos vergleichen: reale Reichweite und Zuverlässigkeit",
    compareDescription: "Vergleichen Sie zwei Elektrofahrzeuge direkt: reale Reichweite, Batterie- und mechanische Probleme.",
    contactTitle: "Kontakt",
    contactDescription: "Kontakt zu EVRS: Vorschläge, Partnerschaften oder Anträge auf Entfernung (nur durch den Autor des Originalinhalts).",
    incentivesTitle: "Förderungen und Prämien für Elektroautos nach Land",
    incentivesDescription: "Kaufprämien, Steuerbefreiungen, Rabatte und Förderungen für Elektrofahrzeuge in Deutschland, Europa, den USA, Brasilien und mehr.",
    incentivesCountryTitle: (c) => `Förderungen für Elektroautos: ${c}`,
    vehicleTitle: (v) => `${v}: reale Reichweite, Batterie und Zuverlässigkeit`,
    vehicleDescription: (v) => `Reale Reichweite, Batteriezustand, Defekte und Rückrufe des ${v}: Tests, Besitzerforen und offizielle Daten.`,
    brandTitle: (b) => `${b}: reale Reichweite und Zuverlässigkeit aller Elektromodelle`,
    brandDescription: (b) => `Reale Reichweite, Batterieprobleme und Zuverlässigkeit aller Elektromodelle von ${b}.`,
    notFoundTitle: "Seite nicht gefunden",
  },
};
