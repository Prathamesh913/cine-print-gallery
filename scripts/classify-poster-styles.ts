import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import { Client } from "@notionhq/client";
import { initAdmin, imageUrlsFromProp } from "./sync-notion-to-firestore.js";
import {
  DEFAULT_BATCH_SIZE,
  DEFAULT_MIN_CONFIDENCE,
  DEFAULT_STYLE_MODEL,
  POSTER_STYLES,
  classifyPosterBatch,
  isValidPosterStyle,
  type CanonicalPosterStyle,
} from "./poster-styles.js";

dotenv.config({ quiet: true });

export interface CliFlags {
  apply: boolean;
  overwrite: boolean;
  batchSize: number;
  minConfidence: number;
  limit: number | null;
  model: string;
  reportPath: string;
  fromReport: string | null;
}

export interface ReportEntry {
  notionPageId: string;
  firestoreIds: string[];
  title: string;
  year: number;
  currentNotionStyle: string;
  proposedStyle: CanonicalPosterStyle;
  confidence: number;
  reason: string;
  action: "update" | "skip-low-confidence";
}

export interface ClassificationReport {
  generatedAt: string;
  model: string;
  minConfidence: number;
  entries: ReportEntry[];
  failures: Array<{ id: string; title: string; error: string }>;
}

const DEFAULT_REPORT_PATH = path.join(".tmp", "style-classification-report.json");

export function parseClassifyFlags(argv: string[]): CliFlags {
  const flags: CliFlags = {
    apply: false,
    overwrite: false,
    batchSize: DEFAULT_BATCH_SIZE,
    minConfidence: DEFAULT_MIN_CONFIDENCE,
    limit: null,
    model: DEFAULT_STYLE_MODEL,
    reportPath: DEFAULT_REPORT_PATH,
    fromReport: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--apply") {
      flags.apply = true;
    } else if (arg === "--dry-run") {
      flags.apply = false;
    } else if (arg === "--overwrite") {
      flags.overwrite = true;
    } else if (arg === "--batch-size" && next) {
      const parsed = Number.parseInt(next, 10);
      if (Number.isFinite(parsed) && parsed > 0) flags.batchSize = Math.min(parsed, 16);
      i += 1;
    } else if (arg === "--min-confidence" && next) {
      const parsed = Number.parseFloat(next);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) flags.minConfidence = parsed;
      i += 1;
    } else if (arg === "--limit" && next) {
      const parsed = Number.parseInt(next, 10);
      if (Number.isFinite(parsed) && parsed > 0) flags.limit = parsed;
      i += 1;
    } else if (arg === "--model" && next) {
      flags.model = next;
      i += 1;
    } else if (arg === "--report" && next) {
      flags.reportPath = next;
      i += 1;
    } else if (arg === "--from-report" && next) {
      flags.fromReport = next;
      i += 1;
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  return flags;
}

function getTitle(props: Record<string, any>): string {
  return (
    props.Name?.title?.[0]?.plain_text ||
    props.Title?.title?.[0]?.plain_text ||
    props.Name?.rich_text?.[0]?.plain_text ||
    "Untitled"
  );
}

async function fetchAllNotionPages(notion: Client, databaseId: string): Promise<any[]> {
  const db: any = await notion.databases.retrieve({ database_id: databaseId });
  const dataSourceId: string | undefined =
    process.env.NOTION_POSTER_DATA_SOURCE_ID?.trim() || db.data_sources?.[0]?.id;
  const pages: any[] = [];
  let cursor: string | undefined;

  do {
    const res: any = dataSourceId
      ? await notion.dataSources.query({
          data_source_id: dataSourceId,
          start_cursor: cursor,
          page_size: 100,
        })
      : await (notion as any).databases.query({
          database_id: databaseId,
          start_cursor: cursor,
          page_size: 100,
        });
    pages.push(...(res.results || []));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);

  return pages;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function printSummary(entries: ReportEntry[], failures: ClassificationReport["failures"]) {
  const counts: Record<string, number> = {};
  let lowConf = 0;
  for (const entry of entries) {
    if (entry.action === "skip-low-confidence") {
      lowConf += 1;
      continue;
    }
    counts[entry.proposedStyle] = (counts[entry.proposedStyle] || 0) + 1;
  }

  console.log("\nStyle breakdown (ready to apply):");
  for (const style of POSTER_STYLES) {
    if (counts[style]) console.log(`  ${style.padEnd(14)} ${counts[style]}`);
  }
  if (lowConf > 0) console.log(`  (low-conf skip) ${lowConf}`);
  if (failures.length > 0) console.log(`  (failed)        ${failures.length}`);
}

async function applyReport(
  notion: Client,
  firestore: FirebaseFirestore.Firestore,
  entries: ReportEntry[],
) {
  const toApply = entries.filter((entry) => entry.action === "update");
  console.log(`\nApplying ${toApply.length} style updates to Notion and Firestore...`);

  let notionUpdated = 0;
  let firestoreUpdated = 0;

  for (const entry of toApply) {
    if (!isValidPosterStyle(entry.proposedStyle)) {
      throw new Error(`Invalid style in report for ${entry.title}: ${entry.proposedStyle}`);
    }

    await notion.pages.update({
      page_id: entry.notionPageId,
      properties: {
        Style: {
          select: { name: entry.proposedStyle },
        },
      },
    });
    notionUpdated += 1;

    if (entry.firestoreIds.length > 0) {
      const batch = firestore.batch();
      for (const docId of entry.firestoreIds) {
        batch.update(firestore.collection("posters").doc(docId), {
          style: entry.proposedStyle,
        });
      }
      await batch.commit();
      firestoreUpdated += entry.firestoreIds.length;
    }

    console.log(
      `  ✓ ${entry.title} → ${entry.proposedStyle} (Notion + ${entry.firestoreIds.length} Firestore doc${entry.firestoreIds.length === 1 ? "" : "s"})`,
    );
  }

  console.log(
    `\nDone: updated ${notionUpdated} Notion page${notionUpdated === 1 ? "" : "s"} and ${firestoreUpdated} Firestore doc${firestoreUpdated === 1 ? "" : "s"}.`,
  );
}

async function main() {
  const flags = parseClassifyFlags(process.argv.slice(2));
  const notionKey = process.env.NOTION_KEY || process.env.NOTION_API_KEY || "";
  const databaseId = process.env.NOTION_DATABASE_ID || "";
  if (!notionKey || !databaseId) {
    throw new Error("Missing NOTION_KEY or NOTION_DATABASE_ID in environment.");
  }

  const notion = new Client({ auth: notionKey });
  const firestore = initAdmin();

  if (flags.fromReport) {
    const raw = await fs.readFile(flags.fromReport, "utf8");
    const report = JSON.parse(raw) as ClassificationReport;
    console.log(`Loaded ${report.entries.length} entries from ${flags.fromReport}`);
    printSummary(report.entries, report.failures || []);
    if (!flags.apply) {
      console.log("\nDry run — pass --apply with --from-report to write these updates.");
      return;
    }
    await applyReport(notion, firestore, report.entries);
    return;
  }

  console.log(
    `Mode: ${flags.apply ? "APPLY" : "DRY RUN"} | Model: ${flags.model} | Batch: ${flags.batchSize} | Min conf: ${flags.minConfidence}`,
  );

  const [pages, snap] = await Promise.all([
    fetchAllNotionPages(notion, databaseId),
    firestore.collection("posters").get(),
  ]);

  const docsByPageId = new Map<string, Array<{ id: string; imageUrl: string }>>();
  for (const doc of snap.docs) {
    const data = doc.data();
    const pageId = typeof data.notionPageId === "string" ? data.notionPageId : "";
    if (!pageId) continue;
    const imageUrl = String(data.image || data.posterImageUrl || "").trim();
    if (!docsByPageId.has(pageId)) docsByPageId.set(pageId, []);
    docsByPageId.get(pageId)!.push({ id: doc.id, imageUrl });
  }

  const candidates = pages
    .map((page) => {
      const props = page.properties || {};
      const currentStyle = String(props.Style?.select?.name || "").trim();
      const fsDocs = docsByPageId.get(page.id) || [];
      const notionImages = imageUrlsFromProp(props["Image URL"]);
      const imageUrl = fsDocs.find((d) => d.imageUrl)?.imageUrl || notionImages[0] || "";
      const year = typeof props.Year?.number === "number" ? props.Year.number : 0;
      return {
        notionPageId: page.id as string,
        firestoreIds: fsDocs.map((d) => d.id),
        title: getTitle(props),
        year,
        currentNotionStyle: currentStyle,
        imageUrl,
      };
    })
    .filter((item) => (flags.overwrite ? true : !item.currentNotionStyle))
    .filter((item) => Boolean(item.imageUrl));

  const targets = flags.limit ? candidates.slice(0, flags.limit) : candidates;
  console.log(
    `Found ${pages.length} Notion pages; classifying ${targets.length} ${flags.overwrite ? "(including tagged)" : "blank"} poster${targets.length === 1 ? "" : "s"}.`,
  );

  if (targets.length === 0) {
    console.log("Nothing to classify.");
    return;
  }

  const targetById = new Map(targets.map((t) => [t.notionPageId, t]));
  const batches = chunk(targets, flags.batchSize);
  const entries: ReportEntry[] = [];
  const failures: ClassificationReport["failures"] = [];

  for (let b = 0; b < batches.length; b += 1) {
    const batch = batches[b];
    console.log(`\nBatch ${b + 1}/${batches.length} (${batch.length} posters)...`);
    const { results, failed } = await classifyPosterBatch(
      batch.map((item) => ({
        id: item.notionPageId,
        title: item.title,
        year: item.year,
        imageUrl: item.imageUrl,
      })),
      { model: flags.model },
    );
    failures.push(...failed);

    for (const f of failed) {
      console.log(`  ! Failed download: ${f.title} (${f.error})`);
    }
    for (const result of results) {
      const target = targetById.get(result.id)!;
      const action: ReportEntry["action"] =
        result.confidence >= flags.minConfidence ? "update" : "skip-low-confidence";
      entries.push({
        notionPageId: target.notionPageId,
        firestoreIds: target.firestoreIds,
        title: target.title,
        year: target.year,
        currentNotionStyle: target.currentNotionStyle,
        proposedStyle: result.style,
        confidence: result.confidence,
        reason: result.reason,
        action,
      });
      const marker = action === "update" ? "→" : "?";
      console.log(
        `  ${marker} ${target.title}: ${result.style} (${result.confidence.toFixed(2)}) — ${result.reason}`,
      );
    }
  }

  const report: ClassificationReport = {
    generatedAt: new Date().toISOString(),
    model: flags.model,
    minConfidence: flags.minConfidence,
    entries,
    failures,
  };

  await fs.mkdir(path.dirname(flags.reportPath), { recursive: true });
  await fs.writeFile(flags.reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(`\nSaved report to ${flags.reportPath}`);
  printSummary(entries, failures);

  if (flags.apply) {
    await applyReport(notion, firestore, entries);
  } else {
    console.log(
      `\nDry run complete. Review ${flags.reportPath}, then run:\n  npx tsx scripts/classify-poster-styles.ts --from-report ${flags.reportPath} --apply`,
    );
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]).endsWith("classify-poster-styles.ts");
if (isEntrypoint) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
