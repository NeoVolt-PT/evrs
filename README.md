<div align="center">

<img src="assets/banner.png" alt="EVRS — Electric Vehicle Real Range & Reliability System" width="100%" />

<br />

**How far does an electric car really go? And how reliable is it?**
An independent aggregator of published owner reports and news, for anyone buying or driving an electric vehicle.

<br />

[![Website](https://img.shields.io/badge/Website-neovolt.app-3DD9FF?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=0E2036)](https://www.neovolt.app/)
[![Next.js](https://img.shields.io/badge/Next.js-TypeScript-F4F8FF?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=0E2036)](https://nextjs.org)
[![Updates](https://img.shields.io/badge/Data-updated%20daily-2EE6A6?style=for-the-badge&logo=githubactions&logoColor=white&labelColor=0E2036)](#%EF%B8%8F-how-it-works)
[![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20PT%20%7C%20FR%20%7C%20ES%20%7C%20DE-FFD166?style=for-the-badge&labelColor=0E2036)](https://www.neovolt.app/)

[**Open the app →**](https://www.neovolt.app/en) · [About](https://www.neovolt.app/en/about) · [Compare (VS)](https://www.neovolt.app/en/compare) · [EV incentives](https://www.neovolt.app/en/incentives)

</div>

---

## 🔋 What is EVRS

**EVRS** (*Electric Vehicle Real Range & Reliability System*) brings together what EV drivers actually experience: **real-world range**, **electronics**, **mechanical** and **battery** issues, and what owners praise.

Official figures (WLTP / EPA) are measured in a lab at mild temperatures. On the road, at motorway speed, in winter or with the climate control on, real range can be **15% to 30%** lower. EVRS collects published owner reports, news, reviews and official safety data to show the difference.

> Covers **100+ brands** and **400+ models**, including Tesla, BYD, Hyundai, Volkswagen, Rivian and BMW.

**Disclaimer:** EVRS does not rate brands or models itself. It presents a classification of published opinions and news. It is not a recommendation to buy or not to buy any vehicle.

---

## ✨ Features

| | Feature | What it does |
|---|---|---|
| 🔎 | **Search by brand and model** | Real-world range, reliability and reported issues for each vehicle. |
| 🏁 | **EVRS Index 0–100** | A gauge that summarises each model's reports in one severity-weighted score. |
| ⚔️ | **VS comparator** | Two vehicles side by side; only models with published reports can be selected. |
| 🛣️ | **Real range vs. WLTP/EPA** | Real-world range figures, always shown in km (imperial units in reports are converted). |
| 🏛️ | **Incentives** | Purchase subsidies, tax benefits and discounts for EVs, by country. |
| 🌍 | **5 languages** | English, Portuguese, French, Spanish and German, each with its own URLs (`/en`, `/pt`, …). |
| 🌗 | **Dark and light themes** | Light theme with beige and pastel colours. |
| 🆔 | **Publication IDs** | Every report has a unique ID, its source link and the dates it was consulted and added. |
| 🗑️ | **Removal requests** | Authors can ask for their content to be removed (only requests from the original author are accepted). |
| 🍪 | **Consent first** | Google Analytics loads only after the visitor accepts cookies. |
| 🔄 | **Daily updates** | An automated pipeline collects and classifies new reports every day. |

---

## ⚙️ How it works

```mermaid
flowchart LR
    A["📡 Public sources<br/>owner forums · EV news · video reviews · NHTSA · policy news"] --> B["🤖 AI classification<br/>Positives · Real Range · Electronics · Mechanical · Battery · Informational"]
    B --> C["🧮 Severity-weighted average<br/>neutral start at 50"]
    C --> D["🏁 EVRS gauge<br/>0 – 100"]
```

**1. Collection.** A daily GitHub Actions job reads RSS feeds from owner forums, EV news sites, YouTube review channels, official safety data (NHTSA) and incentive news. Reddit is not collected: commercial reuse of Reddit content requires a licence. Vehicle-history providers are filtered out by a blocklist that a background job keeps up to date.

**2. AI classification.** Each item is summarised in English and classified. Issue categories are used only when the text reports an actual fault, failure, recall or owner complaint; neutral content (guides, specifications, launches) is *Informational*. Summaries are translated on the fly into the reader's language.

**3. Scoring.** Each scored report has a value by category, and the index is their average on a 0–100 scale (see below).

**When the AI quota runs out**, articles are not lost: they go to a retry queue and are processed first on the next daily run (up to 7 attempts).

### EVRS Index

| Category | Value |
|---|:---:|
| 😀 Positives | `1.0` |
| 🛣️ Real Range | `0.75` |
| 🟡 Electronics issue | `0.35` |
| 🟠 Mechanical issue | `0.2` |
| 🔴 Battery issue | `0.0` |
| ⚪ Informational | not scored |

- Every vehicle starts with **3 virtual neutral reports worth 50**, so a few reports cannot produce an extreme score.
- Reports with contradictory information count **half**.
- Incentive measures are listed but not scored.
- Example: 4 positive reports and 1 battery issue give (3×50 + 4×100 + 1×0) ÷ 8 = **69**.
- Bands: below 40 **Critical Risk**, 40–69 **Balanced**, 70 and above **Optimal Reliability**.

The formula lives in [`src/lib/evrsScore.ts`](./src/lib/evrsScore.ts).

---

## 🧱 Stack

| Layer | Technology |
|---|---|
| Web app | [Next.js](https://nextjs.org) (App Router) + TypeScript, server-rendered pages per language |
| Styles | Tailwind CSS v4 (light theme generated by [`scripts/gen-light-theme.mjs`](./scripts/gen-light-theme.mjs)) |
| Database | [Supabase](https://supabase.com) (PostgreSQL), schema in [`schema.sql`](./schema.sql) |
| Data pipeline | Python scrapers in [`/scrapers`](./scrapers), Groq LLMs with free fallbacks |
| Automation | GitHub Actions in [`.github/workflows`](./.github/workflows) |
| Hosting | Vercel |

### Repository layout

```
evrs/
├── .github/workflows/   # Daily scraper and reclassification job
├── assets/              # README images
├── public/              # Static files
├── scrapers/            # Feed collection, AI classification, retry queue, reclassification
├── scripts/             # Light-theme generator and SQL maintenance scripts
├── src/                 # Next.js application
├── schema.sql           # Database schema (safe to re-run)
└── DEPLOYMENT_GUIDE.md  # Deployment guide
```

---

## 🚀 Getting started

```bash
# 1. Clone the repository
git clone https://github.com/NeoVolt-PT/evrs.git
cd evrs

# 2. Install dependencies
npm install

# 3. Create .env.local with your Supabase project (see below)

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

**Website** (`.env.local` locally, project settings on Vercel):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase **publishable / anon** key only. The build fails if a secret or service-role key is used here, because this value is shipped to browsers. |
| `RESEND_API_KEY` | Sends contact and error-report emails |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 (optional) |
| `NEXT_PUBLIC_AMAZON_TAG` | Amazon affiliate tag (optional) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console verification (optional) |

**Scraper** (GitHub Actions secrets):

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase **secret** key (server-side only, never in the website) |
| `GROQ_API_KEY` | AI classification |
| `GEMINI_API_KEY` | Fallback AI provider (optional) |
| `RESEND_API_KEY` | Daily summary email (optional) |

To set up the database and deploy, see the [**Deployment Guide**](./DEPLOYMENT_GUIDE.md).

### Scraper workflow options

The **EV Data Scraper** workflow runs daily at 03:17 UTC. It can also be started from **Actions → Run workflow**, with two options:
- **Only reclassify existing reports:** skips scraping so the whole AI quota goes to moving old reports to the current categories.
- **Purge blocked reports:** permanently deletes existing reports that mention blocked vehicle-history providers.

---

## 🤝 Contributing

Suggestions, fixes and new data sources are welcome.

1. Fork the repository
2. Create a branch: `git checkout -b feat/my-idea`
3. Commit your changes: `git commit -m "Add my idea"`
4. Push the branch: `git push origin feat/my-idea`
5. Open a pull request

Found wrong data for a model? Open an [issue](https://github.com/NeoVolt-PT/evrs/issues) or use the [contact page](https://www.neovolt.app/en/contact).

---

## 👤 Creator

<table>
  <tr>
    <td align="center" width="140">
      <a href="https://github.com/filmfer">
        <img src="https://github.com/filmfer.png?size=200" width="110" alt="Filipe Fernandes" style="border-radius:50%" />
      </a>
    </td>
    <td>
      <h3>Filipe Fernandes</h3>
      <p>Founder and creator of EVRS, through <b>NeoVolt-PT</b>.<br/>
      An independent project bringing transparency to electric mobility.</p>
      <p>
        <a href="https://jfilipefernandes.com"><img src="https://img.shields.io/badge/Website-jfilipefernandes.com-3DD9FF?style=flat-square&labelColor=0E2036" alt="Website" /></a>
        <a href="https://github.com/filmfer"><img src="https://img.shields.io/badge/GitHub-filmfer-F4F8FF?style=flat-square&logo=github&logoColor=white&labelColor=0E2036" alt="GitHub" /></a>
        <a href="https://www.neovolt.app/"><img src="https://img.shields.io/badge/App-neovolt.app-2EE6A6?style=flat-square&labelColor=0E2036" alt="neovolt.app" /></a>
      </p>
    </td>
  </tr>
</table>

---

## 📌 Transparency note

EVRS is an independent project by NeoVolt-PT. Some links to products in the app are Amazon affiliate links, which help keep the servers running at no extra cost to you. The data comes from automated AI analysis of public sources and may contain inaccuracies; it does not replace official manufacturer information.

<div align="center">

<br />

**⚡ Made in Portugal by [Filipe Fernandes](https://jfilipefernandes.com)**

© 2026 NeoVolt-PT · EVRS Project

</div>
