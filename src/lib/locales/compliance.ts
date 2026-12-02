/**
 * Translations for consent, legal disclaimer and publication-metadata UI.
 * Kept in one module so all five languages stay in sync; merged into i18n resources in Providers.
 */
type ComplianceKeys = {
  consent_title: string;
  consent_text: string;
  consent_accept: string;
  consent_reject: string;
  consent_manage: string;
  disclaimer_title: string;
  disclaimer_text: string;
  publication_id: string;
  request_removal: string;
  removal_subject: string;
  removal_message: string;
  removal_policy: string;
  source_publication: string;
  consulted_at: string;
  added_to_db: string;
  theme_to_light: string;
  theme_to_dark: string;
};

export const complianceTranslations: Record<"pt" | "en" | "fr" | "es" | "de", ComplianceKeys> = {
  pt: {
    consent_title: "Cookies e estatísticas",
    consent_text:
      "Utilizamos um cookie essencial e armazenamento local para guardar as suas preferências (idioma, tema e unidades). Com a sua autorização, usamos também cookies do Google Analytics e estatísticas de visitas anónimas para perceber como o site é utilizado. Pode alterar a sua escolha a qualquer momento no rodapé.",
    consent_accept: "Aceitar",
    consent_reject: "Recusar",
    consent_manage: "Preferências de cookies",
    disclaimer_title: "Aviso legal",
    disclaimer_text:
      "A plataforma EVRS e o seu proprietário não classificam marcas nem modelos. A informação apresentada é uma agregação automática de opiniões, testes e notícias publicadas por terceiros que relatam problemas ou boas características de marcas e modelos. Não constitui, de forma alguma, uma recomendação para comprar ou não comprar uma marca ou modelo específico.",
    publication_id: "ID da publicação",
    request_removal: "Pedir remoção",
    removal_subject: "Pedido de remoção — publicação {{id}}",
    removal_message:
      "Solicito a remoção da publicação com o ID {{id}}.\n\nMotivo (ex.: sou o autor do conteúdo original):\n",
    removal_policy:
      "Os pedidos de remoção só são aceites quando feitos pelo autor do conteúdo original. Pedidos de plataformas, empresas ou terceiros não serão considerados.",
    source_publication: "Publicação original",
    consulted_at: "Consultado em",
    added_to_db: "Adicionado à base de dados",
    theme_to_light: "Mudar para tema claro",
    theme_to_dark: "Mudar para tema escuro",
  },
  en: {
    consent_title: "Cookies & analytics",
    consent_text:
      "We use an essential cookie and local storage to remember your preferences (language, theme and units). With your permission, we also use Google Analytics cookies and anonymous visit statistics to understand how the site is used. You can change your choice at any time from the footer.",
    consent_accept: "Accept",
    consent_reject: "Reject",
    consent_manage: "Cookie preferences",
    disclaimer_title: "Disclaimer",
    disclaimer_text:
      "The EVRS platform and its owner do not rate or classify brands or models. The information shown is an automated aggregation of opinions, tests and news published by third parties that report issues or positive characteristics of brands and models. It is in no way a recommendation to buy or not to buy any specific brand or model.",
    publication_id: "Publication ID",
    request_removal: "Request removal",
    removal_subject: "Removal request — publication {{id}}",
    removal_message:
      "I request the removal of the publication with ID {{id}}.\n\nReason (e.g. I am the author of the original content):\n",
    removal_policy:
      "Removal requests are only accepted from the author of the original content. Requests from platforms, companies or other third parties will not be considered.",
    source_publication: "Original publication",
    consulted_at: "Consulted on",
    added_to_db: "Added to database",
    theme_to_light: "Switch to light theme",
    theme_to_dark: "Switch to dark theme",
  },
  fr: {
    consent_title: "Cookies et statistiques",
    consent_text:
      "Nous utilisons un cookie essentiel et un stockage local pour mémoriser vos préférences (langue, thème et unités). Avec votre accord, nous utilisons également les cookies de Google Analytics et des statistiques de visite anonymes pour comprendre l'utilisation du site. Vous pouvez modifier votre choix à tout moment depuis le pied de page.",
    consent_accept: "Accepter",
    consent_reject: "Refuser",
    consent_manage: "Préférences de cookies",
    disclaimer_title: "Avertissement",
    disclaimer_text:
      "La plateforme EVRS et son propriétaire ne notent ni ne classent les marques ou les modèles. Les informations affichées sont une agrégation automatique d'avis, d'essais et d'actualités publiés par des tiers qui signalent des problèmes ou des qualités de marques et de modèles. Il ne s'agit en aucun cas d'une recommandation d'acheter ou de ne pas acheter une marque ou un modèle spécifique.",
    publication_id: "ID de la publication",
    request_removal: "Demander la suppression",
    removal_subject: "Demande de suppression — publication {{id}}",
    removal_message:
      "Je demande la suppression de la publication portant l'ID {{id}}.\n\nMotif (ex. : je suis l'auteur du contenu original) :\n",
    removal_policy:
      "Les demandes de suppression ne sont acceptées que si elles émanent de l'auteur du contenu original. Les demandes de plateformes, d'entreprises ou de tiers ne seront pas prises en compte.",
    source_publication: "Publication originale",
    consulted_at: "Consulté le",
    added_to_db: "Ajouté à la base de données",
    theme_to_light: "Passer au thème clair",
    theme_to_dark: "Passer au thème sombre",
  },
  es: {
    consent_title: "Cookies y estadísticas",
    consent_text:
      "Utilizamos una cookie esencial y almacenamiento local para recordar sus preferencias (idioma, tema y unidades). Con su permiso, también usamos cookies de Google Analytics y estadísticas de visitas anónimas para entender cómo se utiliza el sitio. Puede cambiar su elección en cualquier momento desde el pie de página.",
    consent_accept: "Aceptar",
    consent_reject: "Rechazar",
    consent_manage: "Preferencias de cookies",
    disclaimer_title: "Aviso legal",
    disclaimer_text:
      "La plataforma EVRS y su propietario no califican ni clasifican marcas o modelos. La información mostrada es una agregación automática de opiniones, pruebas y noticias publicadas por terceros que informan de problemas o de buenas características de marcas y modelos. En ningún caso constituye una recomendación para comprar o no comprar una marca o modelo específico.",
    publication_id: "ID de la publicación",
    request_removal: "Solicitar eliminación",
    removal_subject: "Solicitud de eliminación — publicación {{id}}",
    removal_message:
      "Solicito la eliminación de la publicación con ID {{id}}.\n\nMotivo (p. ej.: soy el autor del contenido original):\n",
    removal_policy:
      "Las solicitudes de eliminación solo se aceptan si las realiza el autor del contenido original. No se tendrán en cuenta las solicitudes de plataformas, empresas u otros terceros.",
    source_publication: "Publicación original",
    consulted_at: "Consultado el",
    added_to_db: "Añadido a la base de datos",
    theme_to_light: "Cambiar al tema claro",
    theme_to_dark: "Cambiar al tema oscuro",
  },
  de: {
    consent_title: "Cookies & Statistik",
    consent_text:
      "Wir verwenden ein notwendiges Cookie und lokalen Speicher, um Ihre Einstellungen (Sprache, Design und Einheiten) zu speichern. Mit Ihrer Zustimmung nutzen wir außerdem Google-Analytics-Cookies und anonyme Besuchsstatistiken, um zu verstehen, wie die Website genutzt wird. Sie können Ihre Auswahl jederzeit in der Fußzeile ändern.",
    consent_accept: "Akzeptieren",
    consent_reject: "Ablehnen",
    consent_manage: "Cookie-Einstellungen",
    disclaimer_title: "Haftungsausschluss",
    disclaimer_text:
      "Die Plattform EVRS und ihr Betreiber bewerten oder klassifizieren keine Marken oder Modelle. Die angezeigten Informationen sind eine automatische Zusammenstellung von Meinungen, Tests und Nachrichten Dritter, die über Probleme oder positive Eigenschaften von Marken und Modellen berichten. Sie stellen in keiner Weise eine Empfehlung dar, eine bestimmte Marke oder ein bestimmtes Modell zu kaufen oder nicht zu kaufen.",
    publication_id: "Veröffentlichungs-ID",
    request_removal: "Entfernung beantragen",
    removal_subject: "Antrag auf Entfernung — Veröffentlichung {{id}}",
    removal_message:
      "Ich beantrage die Entfernung der Veröffentlichung mit der ID {{id}}.\n\nGrund (z. B. ich bin der Autor des Originalinhalts):\n",
    removal_policy:
      "Anträge auf Entfernung werden nur vom Autor des Originalinhalts angenommen. Anträge von Plattformen, Unternehmen oder sonstigen Dritten werden nicht berücksichtigt.",
    source_publication: "Originalveröffentlichung",
    consulted_at: "Abgerufen am",
    added_to_db: "Zur Datenbank hinzugefügt",
    theme_to_light: "Zum hellen Design wechseln",
    theme_to_dark: "Zum dunklen Design wechseln",
  },
};
