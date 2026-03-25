// ─── Intelligent Prompt Engine ──────────────────────────────────────
// Takes raw user inputs as a FOUNDATION and transforms them into a
// professionally crafted, enriched prompt for Perplexity Computer.
// User inputs are never copied 1:1 — they are analyzed, expanded,
// restructured, and enhanced.

interface PromptInputs {
  idea?: string;
  projectName?: string;
  problem?: string;
  target?: string;
  features?: string;
  tech?: string;
  style?: string;
  extra?: string;
}

// ─── Project Type Detection ─────────────────────────────────────────

function detectProjectType(inputs: PromptInputs): string {
  const all = Object.values(inputs).join(" ").toLowerCase();
  if (/\b(shop|store|e.?commerce|online.?shop|marketplace|marktplatz|warenkorb|checkout|bestell)\b/.test(all))
    return "ecommerce";
  if (/\b(spiel|game|quiz|browser.?game)\b/.test(all))
    return "game";
  if (/\b(automatisierung|automation|workflow|bot|script|skript|cron|integration)\b/.test(all))
    return "automation";
  if (/\b(analyse|report|bericht|monitoring|analytics)\b/.test(all) && !/\b(task|aufgabe|projekt|kanban)\b/.test(all))
    return "analytics";
  if (/\b(landingpage|landing.?page|website|webseite|homepage|portfolio|blog)\b/.test(all))
    return "website";
  if (/\b(app|webapp|web.?app|saas|plattform|tool|anwendung|applikation|dashboard)\b/.test(all))
    return "webapp";
  return "webapp";
}

// ─── Text Enrichment Functions ──────────────────────────────────────

/**
 * Capitalizes first letter of a string.
 */
function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Enriches a raw idea/vision into a full product description.
 * Extracts the core concept and frames it as a clear product vision.
 */
function enrichVision(idea: string, type: string): string {
  const raw = idea.trim();
  if (!raw) return "";

  const typeContext: Record<string, string> = {
    webapp: "eine Webapplikation",
    ecommerce: "eine E-Commerce-Plattform",
    website: "eine Website",
    game: "ein Browser-Spiel",
    analytics: "ein Analyse-Tool",
    automation: "ein Automatisierungs-Tool",
  };

  const ctx = typeContext[type] || "eine Webapplikation";

  // Check if the user already wrote a complete sentence
  const isFullSentence = raw.length > 80 && /[.!]$/.test(raw);
  if (isFullSentence) {
    return raw;
  }

  // Build an enriched vision paragraph
  const parts: string[] = [];
  parts.push(`Entwickle ${ctx}, die folgendes Konzept umsetzt: ${raw}.`);
  parts.push(`Die Anwendung soll sich wie ein professionelles, marktreifes Produkt anfühlen — nicht wie ein Prototyp oder eine Demo.`);
  parts.push(`Setze das Konzept so um, dass ein Nutzer es sofort versteht und ohne Erklärung bedienen kann.`);

  return parts.join(" ");
}

/**
 * Enriches target audience into a detailed user persona description.
 */
function enrichTarget(target: string, idea: string): string {
  const raw = target.trim();
  if (!raw) return "";

  const parts: string[] = [];
  parts.push(`Primäre Zielgruppe: ${raw}.`);

  // Infer usage context
  const all = (target + " " + idea).toLowerCase();
  if (/\b(täglich|daily|jeden tag|regelmäßig|routine)\b/.test(all)) {
    parts.push("Diese Nutzer verwenden das Produkt regelmäßig, daher ist eine effiziente, ablenkungsfreie Bedienung entscheidend.");
  }
  if (/\b(teams?|zusammen|gemeinsam|kollabor|mitarbeiter|kollegen)\b/.test(all)) {
    parts.push("Da mehrere Personen zusammenarbeiten, muss die Anwendung kollaborative Nutzung unterstützen und klar zeigen, wer was getan hat.");
  }
  if (/\b(anfänger|einsteiger|nicht.?technisch|einfach|simpel|unkompliziert)\b/.test(all)) {
    parts.push("Die Zielgruppe ist nicht technikaffin — die Oberfläche muss selbsterklärend sein, ohne Fachbegriffe und mit klaren Handlungsaufforderungen.");
  }
  if (/\b(profi|experte|fortgeschritten|power.?user|entwickler|designer)\b/.test(all)) {
    parts.push("Diese Nutzer erwarten fortgeschrittene Funktionen, Tastaturkürzel und effiziente Workflows ohne unnötige Bestätigungsdialoge.");
  }

  parts.push("Passe die gesamte Benutzerführung, Sprache und Komplexität auf diese Zielgruppe an.");
  return parts.join(" ");
}

/**
 * Enriches problem statement into a clear problem-solution narrative.
 */
function enrichProblem(problem: string, idea: string): string {
  const raw = problem.trim();
  if (!raw) return "";

  const parts: string[] = [];
  parts.push(`Das Kernproblem: ${raw}.`);
  parts.push(`Die Anwendung löst dieses Problem, indem sie einen klar strukturierten, intuitiven Workflow bietet, der den Nutzer Schritt für Schritt zum Ziel führt.`);

  // Infer solution approach from context
  const all = (problem + " " + idea).toLowerCase();
  if (/\b(überblick|übersicht|chaos|unordnung|verlier|vergessen|vergisst)\b/.test(all)) {
    parts.push("Fokus auf Übersichtlichkeit: Dashboard-Ansicht mit den wichtigsten Informationen auf einen Blick, ohne dass der Nutzer suchen muss.");
  }
  if (/\b(zeit|schnell|langsam|aufwand|umständlich|kompliziert|manuell)\b/.test(all)) {
    parts.push("Fokus auf Effizienz: Reduziere manuelle Schritte auf das Minimum. Automatisiere wiederkehrende Abläufe und biete Shortcuts für häufige Aktionen.");
  }
  if (/\b(teuer|kosten|preis|günstig|budget|sparen)\b/.test(all)) {
    parts.push("Kommuniziere den Mehrwert klar — zeige dem Nutzer, wie viel Zeit oder Geld er durch die Nutzung spart.");
  }

  return parts.join(" ");
}

/**
 * Enriches features list into detailed functional specifications.
 */
function enrichFeatures(features: string, type: string): string {
  const raw = features.trim();
  if (!raw) return "";

  // Split into individual features
  const items = raw.split(/[,;\n]+/).map((f) => f.trim()).filter(Boolean);

  if (items.length === 0) return "";

  const enriched: string[] = [];

  for (const item of items) {
    const lower = item.toLowerCase();

    // Enrich known feature patterns with implementation details
    if (/\b(suche|search|such)\b/.test(lower)) {
      enriched.push(`**${cap(item)}:** Echtzeit-Suchfunktion mit sofortiger Ergebnisanzeige während der Eingabe (kein Submit nötig). Suchbegriffe hervorheben, Ergebnisanzahl anzeigen und Option zum Zurücksetzen.`);
    } else if (/\b(filter|filtern|sortier|kategorie)\b/.test(lower)) {
      enriched.push(`**${cap(item)}:** Mehrstufiges Filtersystem mit visueller Anzeige der aktiven Filter und einem „Alle zurücksetzen"-Button. Filter sofort anwenden, ohne extra Bestätigung.`);
    } else if (/\b(warenkorb|cart|einkauf)\b/.test(lower)) {
      enriched.push(`**Warenkorb:** Als Slide-Over-Panel von rechts, das sich beim Hinzufügen eines Produkts automatisch öffnet. Mengenänderung per Plus/Minus-Buttons, Entfernen mit Undo-Option. Gesamtsumme und Versandkosten immer sichtbar.`);
    } else if (/\b(checkout|kasse|bezahl|zahlung)\b/.test(lower)) {
      enriched.push(`**Checkout:** Maximal 3-Schritte-Prozess (Adresse → Versand → Zahlung). Fortschrittsanzeige am oberen Rand. Gastzugang ohne Registrierungszwang. Bestellübersicht auf der letzten Seite.`);
    } else if (/\b(login|auth|anmeld|registrier|konto|account)\b/.test(lower)) {
      enriched.push(`**Authentifizierung:** Übersichtliches Login/Registrierungs-Formular mit Inline-Validierung. E-Mail und Passwort als Mindestanforderung. Klare Fehlermeldungen bei ungültigen Eingaben.`);
    } else if (/\b(bewertung|bewertungen|review|reviews|rating|stern)\b/.test(lower)) {
      enriched.push(`**Bewertungssystem:** Sternebewertung (1-5) mit optionalem Textkommentar. Durchschnittsbewertung und Anzahl prominent anzeigen. Hilfreich-Markierung für bestehende Bewertungen.`);
    } else if (/\b(dashboard|übersicht|überblick)\b/.test(lower)) {
      enriched.push(`**Dashboard:** Zentrale Übersichtsseite mit den wichtigsten KPIs als Kennzahlenkarten am oberen Rand. Darunter kontextbezogene Widgets (Listen, Charts, letzte Aktivitäten). Schnellaktionen für häufige Aufgaben.`);
    } else if (/\b(kanban|board|spalte|drag)\b/.test(lower)) {
      enriched.push(`**Kanban-Board:** Spalten-basiertes Layout mit Drag-and-Drop zum Verschieben von Karten zwischen Spalten. Spaltenüberschriften editierbar, Kartenvorschau mit Titel, Zuweisung und Farbkategorie. Karte anklicken öffnet Detail-Ansicht.`);
    } else if (/\b(zeiterfassung|timer|tracking|stoppuhr|stunden)\b/.test(lower)) {
      enriched.push(`**Zeiterfassung:** Start/Stop-Timer mit einem Klick. Manuelle Nacherfassung möglich. Tages- und Wochenübersicht als Balkendiagramm. Export der erfassten Zeiten als Tabelle.`);
    } else if (/(benachrichtig|notification|alert|erinnerung|remind)/i.test(lower)) {
      enriched.push(`**Benachrichtigungen:** In-App-Benachrichtigungssystem mit Glocken-Icon und Ungelesen-Zähler. Benachrichtigungsliste als Dropdown mit Zeitstempel und Direktlinks zur betroffenen Stelle.`);
    } else if (/\b(profil|einstellung|settings|konfigur)\b/.test(lower)) {
      enriched.push(`**Einstellungen:** Übersichtliche Settings-Seite mit klaren Kategorien. Änderungen sofort speichern (kein extra „Speichern"-Button nötig) mit kurzer Bestätigungsmeldung.`);
    } else if (/\b(export|download|csv|pdf|bericht)\b/.test(lower)) {
      enriched.push(`**Export-Funktion:** Datenexport als CSV und PDF. Klarer Download-Button mit Formatauswahl. Bei großen Datenmengen Fortschrittsanzeige.`);
    } else if (/\b(galerie|bilder|fotos?|upload|hochlad)\b/.test(lower)) {
      enriched.push(`**Bildergalerie:** Grid-Layout mit Lightbox bei Klick. Drag-and-Drop-Upload für neue Bilder. Fortschrittsanzeige beim Upload. Zoom und Navigation zwischen Bildern in der Lightbox.`);
    } else if (/\b(chat|nachricht|messaging|kommunik)\b/.test(lower)) {
      enriched.push(`**Nachrichtenfunktion:** Chat-Interface mit Echtzeitanzeige. Nachrichten mit Zeitstempel und Senderkennung. Eingabefeld am unteren Rand mit Senden-Button und Enter-Shortcut.`);
    } else if (/\b(kalender|termin|calendar|datum|event)\b/.test(lower)) {
      enriched.push(`**Kalender:** Monats-, Wochen- und Tagesansicht mit Umschaltung. Events farblich nach Kategorie kodiert. Klick auf Tag/Zeitslot öffnet Erstellungsdialog. Drag zum Verschieben von Terminen.`);
    } else if (/\b(produkt|katalog|artikel|listing|sortiment|produktkatalog)\b/.test(lower)) {
      enriched.push(`**${cap(item)}:** Übersichtliches Grid-Layout (2 Spalten mobil, 3-4 Desktop) mit Produktbild, Name, Preis und optionalem Badge (Neu, Sale). Hover zeigt Schnellansicht-Option.`);
    } else {
      // Generic enrichment: add implementation guidance
      enriched.push(`**${cap(item)}:** Implementiere diese Funktion vollständig mit durchdachter Benutzerführung, passenden Lade- und Fehlerzuständen und responsivem Layout.`);
    }
  }

  return enriched.join("\n");
}

/**
 * Enriches design/style input into detailed design specifications.
 */
function enrichDesign(style: string, type: string, inputs: PromptInputs): string {
  const raw = style?.trim() || "";
  const all = Object.values(inputs).join(" ").toLowerCase();
  const parts: string[] = [];

  if (raw) {
    // Expand the user's design direction
    const lower = raw.toLowerCase();

    if (/\b(apple|minimal|clean|schlicht)\b/.test(lower)) {
      parts.push(`Visueller Stil: Minimalistisch und clean, inspiriert vom Apple-Design. Großzügiger Weißraum, reduzierte Farbpalette (Schwarz, Weiß, ein subtiler Akzent), feine Linien und Borders. Kein visuelles Rauschen — jedes Element muss einen Zweck erfüllen.`);
    } else if (/\b(dunkel|dark|nacht)\b/.test(lower)) {
      parts.push(`Visueller Stil: Dark Mode als primäres Farbschema. Dunkle Hintergründe (nicht reines Schwarz, sondern tiefes Grau), helle Schrift mit hohem Kontrast. Akzentfarbe für interaktive Elemente. Subtile Elevation durch leicht hellere Flächen statt Schatten.`);
    } else if (/\b(bunt|farbenfroh|verspielt|playful|kreativ)\b/.test(lower)) {
      parts.push(`Visueller Stil: Lebendig und kreativ mit einer mutigen Farbpalette. Abgerundete Ecken (border-radius groß), weiche Schatten und freundliche Typografie. Die Farben sollen Energie vermitteln, aber dennoch harmonisch wirken.`);
    } else if (/\b(professionell|seriös|corporate|business)\b/.test(lower)) {
      parts.push(`Visueller Stil: Professionell und seriös. Gedeckte Farben (Dunkelblau, Grau, Weiß), klare Linien, strukturiertes Layout. Vermittelt Vertrauen und Kompetenz. Keine verspielten Elemente.`);
    } else if (/\b(luxus|premium|elegant|hochwertig)\b/.test(lower)) {
      parts.push(`Visueller Stil: Hochwertig und elegant. Viel Weißraum, eine Serif-Schrift für Headlines, dezente Gold- oder Champagner-Akzente. Bilder groß und bildschirmfüllend. Weniger ist mehr.`);
    } else {
      parts.push(`Visueller Stil: ${raw}. Setze diese Richtung konsequent um — als durchgängiges Design-System mit abgestimmten Farben, Typografie und Abständen.`);
    }

    // Check for references to specific apps/brands
    if (/\b(linear|notion|stripe|vercel|arc|raycast)\b/.test(lower)) {
      parts.push(`Orientiere dich am Designstil der genannten Referenz: reduzierte Ästhetik, durchdachte Typografie-Hierarchie, subtile Animationen und professionelle Detailarbeit.`);
    }
  } else {
    // No explicit style — infer from context
    if (/\b(kinder|kids|schule|lernen|spielerisch)\b/.test(all)) {
      parts.push(`Visueller Stil: Freundlich und einladend mit abgerundeten Formen, warmen Farben und einer gut lesbaren, großen Schrift. Die Oberfläche soll Spaß machen und intuitiv bedienbar sein.`);
    } else if (/\b(kreativ|kunst|design|portfolio|galerie|keramik|handgemacht)\b/.test(all)) {
      parts.push(`Visueller Stil: Kreativ und visuell ausdrucksstark. Große Bilder als zentrales Element, reduzierte Typografie die nicht vom Inhalt ablenkt, und ein Layout das der Ästhetik der präsentierten Inhalte Raum gibt.`);
    } else if (type === "ecommerce") {
      parts.push(`Visueller Stil: Modern und vertrauenserweckend. Klare Produktpräsentation mit hochwertigen Bildern, gut lesbaren Preisen und prominenten Call-to-Actions. Neutraler Hintergrund, damit die Produkte im Vordergrund stehen.`);
    } else if (type === "analytics") {
      parts.push(`Visueller Stil: Datenorientiert und übersichtlich. Klare Hierarchie zwischen KPIs und Detaildaten. Zurückhaltende Farben für die Oberfläche, satte Farben nur für Datenpunkte und Charts.`);
    } else {
      parts.push(`Visueller Stil: Modern und professionell. Neutrale Grundfarben (Weiß, Grau) mit einer markanten Akzentfarbe für interaktive Elemente. Klare Typografie-Hierarchie und großzügige Abstände.`);
    }
  }

  // Always add these universal design instructions
  parts.push(`Typografie: Maximal eine Schriftfamilie (Inter, Satoshi oder DM Sans). Hierarchie ausschließlich über Schriftgewicht und -größe — nicht über verschiedene Fonts.`);
  parts.push(`Layout: Klare Sektionen mit ausreichend Weißraum. Mobile-first-Ansatz. Auf Smartphones muss die App genauso gut funktionieren wie auf dem Desktop.`);

  return parts.join("\n");
}

/**
 * Enriches technical preferences into actionable specifications.
 */
function enrichTech(tech: string, type: string): string {
  const raw = tech?.trim() || "";
  if (!raw || /^(keine|nein|nix|nichts|egal|no)$/i.test(raw)) return "";

  const parts: string[] = [];
  const lower = raw.toLowerCase();

  // Expand mentioned technologies
  if (/\b(react)\b/.test(lower)) {
    parts.push("Frontend mit React und TypeScript. Funktionale Komponenten mit Hooks, kein Class-basierter Code.");
  }
  if (/\b(vue)\b/.test(lower)) {
    parts.push("Frontend mit Vue.js 3 (Composition API) und TypeScript.");
  }
  if (/\b(tailwind)\b/.test(lower)) {
    parts.push("Styling mit Tailwind CSS. Utility-first-Ansatz, keine eigenen CSS-Klassen wo Tailwind ausreicht.");
  }
  if (/\b(dark.?mode|dunkl|dunkel)\b/.test(lower)) {
    parts.push("Dark Mode implementieren: CSS-Variablen für beide Themes, Toggle-Button in der Oberfläche, System-Präferenz als Standard erkennen.");
  }
  if (/\b(api|rest|backend|server|datenbank|database|db)\b/.test(lower)) {
    parts.push("Backend mit RESTful API-Architektur. Klare Endpunkt-Struktur, Input-Validierung und sinnvolle HTTP-Statuscodes.");
  }
  if (/\b(mobile|responsive|handy|smartphone)\b/.test(lower)) {
    parts.push("Mobile-Optimierung als Priorität: Touch-Targets mindestens 44x44px, kein Hover-abhängiges UI, performantes Scrolling.");
  }

  // If user just wrote something generic, enrich it
  if (parts.length === 0) {
    parts.push(`Technische Anforderungen: ${raw}. Setze diese Vorgaben mit modernen Best Practices um.`);
  }

  return parts.join("\n");
}

/**
 * Builds the requirements section with detailed, actionable items.
 */
function buildRequirements(type: string, inputs: PromptInputs): string[] {
  const reqs: string[] = [];
  const all = Object.values(inputs).join(" ").toLowerCase();

  // Universal — but more specific than before
  reqs.push("Vollständig funktionale Anwendung mit echten Daten und Interaktionen — kein Platzhalter-Content wie \"Lorem ipsum\" oder leere Beispieldaten");
  reqs.push("Responsive Design: Pixel-perfekt auf Desktop (1280px+) und Mobile (375px). Kein Element darf auf dem Smartphone überlaufen oder abgeschnitten werden");
  reqs.push("Konsistentes Design-System: Alle Farben, Abstände, Schriftgrößen und Radien aus einem zentralen Theme. Keine willkürlichen Einzelwerte");
  reqs.push("Durchdachte Benutzerführung: Der Nutzer versteht bei jedem Schritt, wo er ist, was er tun kann und wie er zurückkommt");

  if (type === "webapp" || type === "saas") {
    reqs.push("Loading-States: Skeleton-Screens statt Spinner während Daten geladen werden. Der Nutzer soll die Seitenstruktur schon sehen, bevor die Inhalte da sind");
    reqs.push("Formulare: Inline-Validierung bei jeder Eingabe, nicht erst beim Absenden. Fehlermeldungen direkt unter dem betroffenen Feld mit konkretem Hinweis zur Lösung");
    reqs.push("Leere Zustände: Wenn keine Daten vorhanden sind, eine einladende Meldung mit klarer Handlungsaufforderung (z.B. \"Noch keine Einträge — erstelle deinen ersten\")");
  }
  if (type === "ecommerce") {
    reqs.push("Vertrauenselemente auf jeder Seite: Sichere-Zahlung-Icons, Rückgaberecht-Hinweis, Versandinfo und Kontaktmöglichkeit");
    reqs.push("Checkout: Maximal 3 Schritte, Gastzugang ohne Registrierungszwang, Bestellübersicht vor dem Kauf");
    reqs.push("Produktfilter: Sofort anwendbar ohne extra Bestätigungs-Button, aktive Filter sichtbar mit Zurücksetzen-Option");
  }
  if (type === "game") {
    reqs.push("Flüssige Animationen (mindestens 30fps) und sofortiges visuelles Feedback bei jeder Interaktion");
    reqs.push("Spielstand automatisch speichern. Score-Tracking mit persönlichem Highscore");
  }
  if (type === "website") {
    reqs.push("Performance: Seitenladezeit unter 3 Sekunden. Bilder lazy-loaden, Schriften mit font-display: swap");
    reqs.push("SEO: Jede Seite mit einzigartigem Title-Tag (50-60 Zeichen) und Meta-Description (120-160 Zeichen). Semantisches HTML (main, nav, article, section)");
  }

  if (/\b(login|auth|anmeldung|registrierung|konto|account|benutzer)\b/.test(all)) {
    reqs.push("Authentifizierung: Login- und Registrierungsformular mit Inline-Validierung, Session-Management und geschützten Routen");
  }
  if (/\b(suche|search|filter|filtern|sortier)\b/.test(all)) {
    reqs.push("Such- und Filterfunktion: Echtzeit-Ergebnisse während der Eingabe, Ergebnisanzahl anzeigen, Filter kombinierbar");
  }
  if (/\b(daten|data|speicher|persistenz|datenbank|database|sichern|save)\b/.test(all)) {
    reqs.push("Datenpersistenz: Alle Nutzerdaten serverseitig speichern. Daten bleiben nach Neuladen, Session-Wechsel und Browser-Neustart erhalten");
  }

  reqs.push("Code-Qualität: TypeScript ohne any-Types, klare Komponentenstruktur, keine auskommentierten Code-Blöcke, keine console.log-Statements im Production-Code");

  return reqs;
}

// ─── Core Engine ────────────────────────────────────────────────────

export function buildOptimizedPrompt(inputs: PromptInputs): string {
  const type = detectProjectType(inputs);
  const requirements = buildRequirements(type, inputs);
  const sections: string[] = [];

  // ─── Opening: authoritative, specific instruction ───
  const typeLabels: Record<string, string> = {
    website: "eine professionelle, vollständig gestaltete Website",
    webapp: "eine vollständige, produktionsreife Webapplikation",
    ecommerce: "einen professionellen, funktionsfähigen Online-Shop",
    game: "ein ausgefeiltes, interaktives Browser-Spiel",
    automation: "eine zuverlässige Automatisierungslösung",
    analytics: "ein übersichtliches, datengetriebenes Analyse-Dashboard",
  };
  const typeLabel = typeLabels[type] || "eine vollständige, produktionsreife Webapplikation";
  sections.push(`Baue mir ${typeLabel}.\n`);

  // ─── Project Name (only if provided) ───
  if (inputs.projectName?.trim()) {
    sections.push(`## Projektname\n${inputs.projectName.trim()}\n`);
  }

  // ─── Vision (enriched) ───
  const vision = enrichVision(inputs.idea || "", type);
  if (vision) {
    sections.push(`## Vision & Konzept\n${vision}\n`);
  }

  // ─── Target Audience (enriched) ───
  const target = enrichTarget(inputs.target || "", inputs.idea || "");
  if (target) {
    sections.push(`## Zielgruppe & Nutzungskontext\n${target}\n`);
  }

  // ─── Problem & Solution (enriched) ───
  const problem = enrichProblem(inputs.problem || "", inputs.idea || "");
  if (problem) {
    sections.push(`## Problem & Lösungsansatz\n${problem}\n`);
  }

  // ─── Features (enriched with implementation details) ───
  const features = enrichFeatures(inputs.features || "", type);
  if (features) {
    sections.push(`## Funktionsumfang & Umsetzung\n${features}\n`);
  }

  // ─── Design (enriched with specific design language) ───
  const design = enrichDesign(inputs.style || "", type, inputs);
  if (design) {
    sections.push(`## Design & Gestaltung\n${design}\n`);
  }

  // ─── Technical (enriched) ───
  const tech = enrichTech(inputs.tech || "", type);
  if (tech) {
    sections.push(`## Technische Umsetzung\n${tech}\n`);
  }

  // ─── Extra notes (only if substantial) ───
  if (inputs.extra?.trim() && !/^(keine|nein|fertig|nix|nichts|no)$/i.test(inputs.extra.trim())) {
    sections.push(`## Zusätzliche Anforderungen\n${inputs.extra.trim()}\n`);
  }

  // ─── Requirements (dynamically generated, detailed) ───
  sections.push(`## Qualitätsstandards\n${requirements.map((r) => `- ${r}`).join("\n")}\n`);

  // ─── Skills to set up (with reasons) ───
  const bauplan = buildBauplan(inputs);

  if (bauplan.skills.length > 0) {
    const skillLines = bauplan.skills.map(
      (s) => `### ${s.name}\n${s.description}.\n**Warum:** ${s.reason}\n**Mehrwert:** ${s.impact}`
    );
    sections.push(
      `## Skills einrichten\nRichte bitte folgende Skills als wiederverwendbare Agent Skills ein, bevor du mit der Umsetzung startest. Jeder Skill speichert Regeln, die Computer bei jedem zukünftigen Projekt automatisch anwendet:\n\n${skillLines.join("\n\n")}\n`
    );
  }

  // ─── Connectors (with rating and detailed reasons) ───
  if (bauplan.connectors.length > 0) {
    const ratingLabel = (r: number) => r === 5 ? "Unverzichtbar" : r === 4 ? "Sehr empfohlen" : r === 3 ? "Empfohlen" : r === 2 ? "Optional" : "Nice-to-have";
    const stars = (r: number) => "★".repeat(r) + "☆".repeat(5 - r);
    const connectorLines = bauplan.connectors.map(
      (c) => `### ${c.name} ${stars(c.rating)} (${ratingLabel(c.rating)})\n**Warum für dieses Projekt:** ${c.reason}.\n**Aufgabe:** ${c.task}.\n**Mehrwert:** ${c.benefit}`
    );
    sections.push(
      `## Empfohlene Konnektoren\nFolgende Konnektoren sollten für dieses Projekt angebunden werden. Die Bewertung (★★★★★ = unverzichtbar, ★☆☆☆☆ = nice-to-have) zeigt die Priorität:\n\n${connectorLines.join("\n\n")}\n`
    );
  }

  // ─── Closing instruction ───
  sections.push(
    `Achte besonders auf eine hochwertige, durchdachte Benutzeroberfläche. Jedes Detail zählt — von der Typografie über die Abstände bis zu den Hover-Effekten. Das Ergebnis soll sich anfühlen wie ein echtes, professionelles Produkt, das morgen gelauncht werden könnte.`
  );

  return sections.join("\n");
}

// ─── Bauplan Engine ──────────────────────────────────────────────────

export interface BauplanConnector {
  name: string;
  icon: string;
  rating: number; // 1-5, 5 = unverzichtbar
  reason: string;
  benefit: string;
  task: string; // Welche konkrete Aufgabe übernimmt dieser Konnektor?
}

export interface BauplanSkill {
  name: string;
  description: string;
  impact: string;
  reason: string; // Warum wird dieser Skill für dieses Projekt empfohlen?
}

export interface BauplanStep {
  phase: string;
  steps: string[];
}

export interface Bauplan {
  connectors: BauplanConnector[];
  skills: BauplanSkill[];
  phases: BauplanStep[];
  tips: string[];
}

export function buildBauplan(inputs: PromptInputs): Bauplan {
  const type = detectProjectType(inputs);
  const all = Object.values(inputs).join(" ").toLowerCase();
  const hasFeature = (pattern: RegExp) => pattern.test(all);

  const connectors: BauplanConnector[] = [];
  const skills: BauplanSkill[] = [];
  const phases: BauplanStep[] = [];
  const tips: string[] = [];

  // ─── Connectors (all context-dependent, with rating) ───

  // GitHub — only for code-heavy projects
  if (type === "webapp" || type === "ecommerce" || type === "game" || type === "automation" || type === "analytics") {
    connectors.push({
      name: "GitHub",
      icon: "🐙",
      rating: type === "webapp" || type === "ecommerce" ? 5 : 4,
      reason: `Dein ${type === "ecommerce" ? "Shop" : "Projekt"} besteht aus umfangreichem Code, der versioniert und gesichert werden muss`,
      benefit: "Computer pusht den fertigen Code direkt in ein Repository. Du hast sofort eine Versionskontrolle, kannst Änderungen nachvollziehen und bei Problemen zu einer früheren Version zurückkehren.",
      task: "Code-Repository anlegen, Code committen und pushen, Branches für Features verwalten",
    });
  }

  // Google Sheets — only when structured data is involved
  if (type === "ecommerce" || type === "analytics" || hasFeature(/\b(daten|data|produkt|tabelle|liste|csv|import|katalog|inventar|bestand|preis)\b/)) {
    connectors.push({
      name: "Google Sheets",
      icon: "📊",
      rating: type === "ecommerce" ? 5 : 4,
      reason: `${type === "ecommerce" ? "Dein Shop braucht Produktdaten (Namen, Preise, Beschreibungen, Bilder)" : "Dein Projekt arbeitet mit strukturierten Daten"}, die am besten als Tabelle gepflegt werden`,
      benefit: "Statt Daten manuell in den Code einzugeben, liest Computer sie direkt aus deinem Google Sheet. Änderungen an Produkten, Preisen oder Texten machst du einfach in der Tabelle.",
      task: `${type === "ecommerce" ? "Produktkatalog importieren, Preise und Beschreibungen aus Sheet laden, Bestandsdaten synchronisieren" : "Datenquelle für die Anwendung bereitstellen, Import-Logik für tabellarische Daten"}`,
    });
  }

  // Google Drive — only when assets/images are important
  if (type === "ecommerce" || type === "website" || hasFeature(/\b(bild|foto|image|galerie|upload|asset|media|logo|grafik|dokument)\b/)) {
    connectors.push({
      name: "Google Drive",
      icon: "📁",
      rating: type === "ecommerce" || type === "website" ? 4 : 3,
      reason: `${type === "ecommerce" ? "Ein Shop lebt von Produktbildern und Marketing-Material" : type === "website" ? "Eine Website braucht Bilder, Logos und Medien-Assets" : "Dein Projekt verwendet Medien-Dateien"}, die zentral verwaltet werden sollten`,
      benefit: "Bilder, Logos und Dokumente können direkt aus Google Drive geladen werden. Computer greift auf den Ordner zu und integriert die Assets automatisch.",
      task: "Bilder und Assets aus Drive-Ordner laden, Projektdokumentation sichern, fertige Exports ablegen",
    });
  }

  // Notion — for complex projects that need documentation
  if (hasFeature(/\b(team|dokument|wiki|spec|anforderung|brief|planung|roadmap|architektur)\b/) || type === "webapp" || type === "ecommerce") {
    connectors.push({
      name: "Notion",
      icon: "📝",
      rating: hasFeature(/\b(team|dokument|wiki|spec)\b/) ? 4 : 3,
      reason: `${type === "webapp" || type === "ecommerce" ? "Komplexe Projekte" : "Dein Projekt"} profitier${type === "webapp" || type === "ecommerce" ? "en" : "t"} von einer strukturierten Projektdokumentation, die über die Entwicklung hinaus Bestand hat`,
      benefit: "Computer legt eine saubere Projektdokumentation in Notion an — mit Architekturentscheidungen, Feature-Specs und einem Änderungsprotokoll. Ideal als Wissensbasis für spätere Weiterentwicklungen.",
      task: "Projektdokumentation anlegen, Feature-Spezifikationen schreiben, Entscheidungslog führen, README generieren",
    });
  }

  // Slack — only for team/collaboration context
  if (hasFeature(/\b(team|zusammenarbeit|kollaboration|agentur|startup|mitarbeiter|kollegen|abstimmung)\b/)) {
    connectors.push({
      name: "Slack",
      icon: "💬",
      rating: 3,
      reason: "Du arbeitest im Team — automatische Status-Updates ersparen manuelle Abstimmung",
      benefit: "Computer postet Fortschritts-Updates und Deployment-Benachrichtigungen direkt in einen Slack-Channel. Das Team ist immer auf dem aktuellen Stand, ohne nachfragen zu müssen.",
      task: "Fortschritts-Updates in Channel posten, Deployment-Benachrichtigungen senden, Feedback-Anfragen teilen",
    });
  }

  // Google Analytics — for public-facing products
  if (type === "website" || type === "ecommerce") {
    connectors.push({
      name: "Google Analytics",
      icon: "📈",
      rating: type === "ecommerce" ? 5 : 4,
      reason: `${type === "ecommerce" ? "Für einen Online-Shop ist Nutzer-Tracking geschäftskritisch — du musst wissen, wo Kunden abspringen und welche Produkte performen" : "Eine öffentliche Website braucht von Tag 1 Tracking, um Erfolg messen und optimieren zu können"}`,
      benefit: "Computer richtet das Analytics-Tracking direkt beim Bau ein — Events, Seitenaufrufe und Conversion-Ziele. So sammelst du ab dem Launch verwertbare Daten.",
      task: "GA4-Tracking-Code einbinden, relevante Events definieren (Klicks, Formular-Submits, Purchases), Conversion-Goals einrichten",
    });
  }

  // Google Search Console — for SEO-relevant projects
  if (type === "website" || type === "ecommerce" || hasFeature(/\b(seo|google|suchmaschine|indexier|ranking|organisch)\b/)) {
    connectors.push({
      name: "Google Search Console",
      icon: "🔍",
      rating: type === "ecommerce" ? 4 : type === "website" ? 5 : 3,
      reason: `${type === "website" ? "SEO ist für eine Website die wichtigste langfristige Traffic-Quelle" : type === "ecommerce" ? "Organischer Traffic ist für einen Shop die kosteneffizienteste Kundenquelle" : "Dein Projekt hat SEO-Relevanz"}`,
      benefit: "Nach dem Launch überwacht Computer die Indexierung und kann datenbasiert SEO-Verbesserungen vorschlagen — basierend auf echten Suchbegriffen und Klickraten.",
      task: "Sitemap einreichen, Indexierungsstatus prüfen, Suchanfragen analysieren, technische SEO-Fehler identifizieren",
    });
  }

  // Figma — only when design references exist
  if (hasFeature(/\b(figma|design.?datei|mockup|prototyp|wireframe|design.?vorlage|ui.?kit)\b/)) {
    connectors.push({
      name: "Figma",
      icon: "🎨",
      rating: 4,
      reason: "Du hast bereits Design-Vorlagen in Figma — diese sollten als verbindliche Referenz für die Umsetzung dienen",
      benefit: "Computer extrahiert Farben, Abstände, Schriftgrößen und Komponenten-Struktur direkt aus deinen Figma-Designs. Das Ergebnis entspricht exakt deinem Entwurf.",
      task: "Design-Tokens aus Figma extrahieren (Farben, Spacing, Typografie), Komponentenstruktur als Referenz nutzen, Pixel-genaue Umsetzung sicherstellen",
    });
  }

  // Vercel — for production deployments
  if (type === "webapp" || type === "ecommerce") {
    connectors.push({
      name: "Vercel",
      icon: "🚀",
      rating: 2,
      reason: "Perplexity Computer deployed bereits auf eine eigene URL — Vercel wird erst relevant, wenn du eine Custom Domain oder CI/CD brauchst",
      benefit: "Für den produktiven Betrieb mit eigener Domain und automatischen Deployments bei Code-Änderungen. Nicht zwingend für den ersten Launch nötig.",
      task: "Production-Deployment auf Custom Domain, automatische Builds bei Git-Pushes, Environment Variables verwalten",
    });
  }

  // Gmail — for projects with email functionality
  if (hasFeature(/\b(email|e.?mail|newsletter|benachrichtig|bestell.?bestätigung|kontaktformular|versand.?bestätigung)\b/)) {
    connectors.push({
      name: "Gmail",
      icon: "✉️",
      rating: type === "ecommerce" ? 4 : 3,
      reason: `${type === "ecommerce" ? "Ein Shop braucht transaktionale E-Mails (Bestellbestätigung, Versandstatus)" : "Dein Projekt hat E-Mail-Funktionalität (Benachrichtigungen, Kontaktformular)"}`,
      benefit: "Computer kann E-Mail-Versand direkt über Gmail einrichten — für Bestellbestätigungen, Kontaktformulare oder Benachrichtigungen.",
      task: "Transaktionale E-Mails versenden, Kontaktformular-Eingaben weiterleiten, Benachrichtigungen auslösen",
    });
  }

  // Sort by rating (highest first)
  connectors.sort((a, b) => b.rating - a.rating);

  // ─── Skills (all context-dependent with reasons) ───

  // brand-guide — only when visual design matters
  if (type === "website" || type === "ecommerce" || type === "webapp" || hasFeature(/\b(design|marke|brand|corporate|ci|cd|farbe|schrift|logo)\b/)) {
    skills.push({
      name: "brand-guide",
      description: "Farben, Schriften, Tonalität, Bildsprache und UI-Komponentenregeln deiner Marke",
      impact: "Computer wendet bei jedem Projekt automatisch deine Markenidentität an — du musst Farben, Fonts und Tonalität nie wieder manuell erklären.",
      reason: `Dein ${type === "ecommerce" ? "Shop" : type === "website" ? "Website" : "Projekt"} braucht ein konsistentes visuelles Erscheinungsbild. Ohne Brand Guide trifft Computer Designentscheidungen nach eigenem Ermessen — mit dem Skill folgt es deiner Markenidentität.`,
    });
  }

  // code-standards — only for code-producing projects
  if (type === "webapp" || type === "ecommerce" || type === "game" || type === "automation" || type === "analytics") {
    skills.push({
      name: "code-standards",
      description: "Tech-Stack, Ordnerstruktur, Namenskonventionen, bevorzugte Libraries und Coding-Patterns",
      impact: "Jedes Projekt folgt den gleichen technischen Standards — konsistente Architektur, vorhersagbare Struktur, wartbarer Code.",
      reason: `Dein ${type === "ecommerce" ? "Shop" : "Projekt"} wird mit umfangreichem Code gebaut. Ohne diesen Skill wählt Computer den Tech-Stack selbst — mit dem Skill folgt es deinen Präferenzen (z.B. React + Tailwind + Drizzle ORM).`,
    });
  }

  // ecommerce-blueprint — only for shops
  if (type === "ecommerce") {
    skills.push({
      name: "ecommerce-blueprint",
      description: "Produktdaten-Schema, Checkout-Flow (3 Schritte), Zahlungsmethoden, Versandlogik und Trust-Elemente",
      impact: "Jeder Shop wird nach einem bewährten E-Commerce-Muster gebaut — mit allen Details, die du sonst einzeln spezifizieren müsstest.",
      reason: "Ein Online-Shop hat dutzende Detailentscheidungen (Preisformat, Warenkorb-Verhalten, Checkout-Schritte, Versandoptionen). Dieser Skill definiert all diese Entscheidungen einmalig, damit Computer sie bei jedem Shop-Projekt automatisch anwendet.",
    });
  }

  // quality-review — for production projects
  if (type === "webapp" || type === "ecommerce" || type === "website") {
    skills.push({
      name: "quality-review",
      description: "7-stufige QA-Checkliste: Visual, Funktional, A11y, Performance, SEO, Sicherheit, Code-Qualität",
      impact: "Vor jedem Deployment läuft eine automatische Qualitätsprüfung. Probleme werden erkannt und behoben, bevor du sie siehst.",
      reason: `Dein ${type === "ecommerce" ? "Shop" : type === "website" ? "Website" : "Projekt"} geht live und wird von echten Nutzern verwendet. Ohne diesen Skill können Accessibility-Fehler, Performance-Probleme oder Sicherheitslücken unbemerkt bleiben.`,
    });
  }

  // project-documentation — for handoff/maintenance
  if (type === "webapp" || type === "ecommerce" || hasFeature(/\b(team|übergabe|wartung|weiterentwickl|dokumentation|readme|develop)\b/)) {
    skills.push({
      name: "project-documentation",
      description: "README, Architektur-Übersicht, API-Docs, Deployment-Anleitung und Changelog",
      impact: "Jedes Projekt wird automatisch mit professioneller Dokumentation ausgeliefert — sofort verständlich für andere Entwickler oder dein zukünftiges Ich.",
      reason: `${hasFeature(/\b(team|übergabe)\b/) ? "Da das Projekt im Team genutzt oder übergeben wird, ist gute Dokumentation unverzichtbar." : "Selbst wenn du allein arbeitest — in 6 Monaten wirst du froh sein, eine Dokumentation zu haben, die erklärt, wie alles zusammenhängt."}`,
    });
  }

  // seo-checklist — for public websites
  if (type === "website" || (type === "ecommerce" && hasFeature(/\b(seo|google|organisch|suchmaschine|ranking)\b/))) {
    skills.push({
      name: "seo-checklist",
      description: "Meta-Tags, OpenGraph, Schema.org, Core Web Vitals, strukturierte Daten",
      impact: "Jede Seite wird automatisch SEO-optimiert gebaut — Title, Description, Social-Sharing-Tags und Performance.",
      reason: "Deine Website soll in Suchmaschinen gefunden werden. Ohne diesen Skill vergisst Computer möglicherweise Meta-Tags, strukturierte Daten oder Performance-Optimierungen, die für das Google-Ranking entscheidend sind.",
    });
  }

  // content-style — for content-heavy projects
  if (hasFeature(/\b(content|text|blog|artikel|copy|inhalt|redaktion|magazin|beitrag|beschreibung)\b/)) {
    skills.push({
      name: "content-style",
      description: "Tonalität, Schreibstil, Zielgruppenansprache, Content-Strukturregeln",
      impact: "Alle Texte folgen deinem Markenstil — ob Produktbeschreibungen, Blog-Artikel, UI-Copy oder Fehlermeldungen.",
      reason: "Dein Projekt ist content-lastig. Ohne diesen Skill schreibt Computer Texte nach eigenem Ermessen — mit dem Skill folgt es deiner Tonalität (z.B. Du-Form, kurze Sätze, kein Marketing-Jargon).",
    });
  }

  // dashboard-layout — for data-heavy apps
  if (type === "analytics" || hasFeature(/\b(dashboard|kpi|metrik|chart|diagramm|statistik|auswertung|report)\b/)) {
    skills.push({
      name: "dashboard-layout",
      description: "KPI-Karten, Chart-Typen, Farbkodierung, Daten-Hierarchie und Widget-Anordnung",
      impact: "Dashboards folgen einem konsistenten, lesbaren Schema — die wichtigsten Zahlen oben, Details auf Abruf.",
      reason: "Dein Projekt zeigt Daten und Metriken an. Ohne diesen Skill könnte Computer Charts und KPIs willkürlich anordnen — mit dem Skill folgt es einer bewährten Informationshierarchie.",
    });
  }

  // ─── Phases ───
  phases.push({
    phase: "1. Vorbereitung",
    steps: [
      "Konnektoren anbinden (siehe Empfehlungen oben)",
      "Referenzmaterial sammeln: Screenshots von Designs, die dir gefallen, Farbpaletten, Logo-Dateien",
      "Vorhandene Daten vorbereiten (z.B. Produktlisten, Texte, Bilder in einem Google Sheet oder Drive-Ordner)",
      "Skills anlegen, die du wiederverwenden möchtest (siehe Empfehlungen oben)",
    ],
  });
  phases.push({
    phase: "2. Erster Durchlauf",
    steps: [
      "Den generierten Prompt in Perplexity Computer einfügen",
      "Computer wird Rückfragen stellen — beantworte sie möglichst konkret",
      "Erste Version reviewen und konkretes Feedback geben",
      "Screenshots von Stellen machen, die angepasst werden sollen",
    ],
  });
  phases.push({
    phase: "3. Iteration & Feinschliff",
    steps: [
      "Design-Feedback geben: Abstände, Farben, Schriftgrößen konkret benennen",
      "Funktionale Tests durchführen: alle Buttons, Formulare und Links prüfen",
      "Mobile-Ansicht testen und Feedback geben",
      "Edge Cases prüfen: leere Zustände, lange Texte, viele Einträge",
    ],
  });
  phases.push({
    phase: "4. Finalisierung",
    steps: [
      "Finale Version auf der Perplexity-URL testen",
      "Für Custom Domain: Code von Computer in GitHub speichern lassen, dann auf Vercel/Netlify deployen",
      "Dokumentation und README erstellen lassen",
      "Backup des gesamten Codes in Google Drive sichern",
    ],
  });

  // ─── Tips ───
  tips.push("Teile große Projekte in mehrere Sitzungen auf. Erst das Grundgerüst, dann Feature für Feature.");
  tips.push("Lade Screenshots hoch, wenn du Feedback gibst — \"Mach den Button größer\" ist gut, ein Screenshot mit Markierung ist besser.");
  tips.push("Nutze den Memory-Feature: Computer merkt sich deine Präferenzen über Sitzungen hinweg. Sag einmal \"Ich bevorzuge dunkle Designs\", und es gilt für alle zukünftigen Projekte.");
  if (type === "ecommerce") {
    tips.push("Bereite deine Produkte als CSV oder Google Sheet vor (Name, Preis, Beschreibung, Bild-URL). Computer kann die Daten direkt importieren.");
  }
  if (type === "webapp") {
    tips.push("Definiere die 3 wichtigsten User-Flows zuerst. Perfektioniere diese, bevor du weitere Features hinzufügst.");
  }
  if (type === "website") {
    tips.push("Bereite Texte und Bilder vorab vor. Computer erstellt dir die Website, aber eigene Fotos und Texte machen das Ergebnis deutlich professioneller.");
  }
  tips.push("Erstelle dir einen Skill mit deinem Brand Guide — so muss Computer nicht jedes Mal nachfragen, welche Farben und Schriften du nutzt.");

  return { connectors, skills, phases, tips };
}
