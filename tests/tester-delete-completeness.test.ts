import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { eq, getTableColumns, getTableName, is } from "drizzle-orm";
import { PgTable, getTableConfig, type PgColumn } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTester, deleteTesterCompletely } from "@/lib/data";

// Enforces the CLAUDE.md rule: every table with a tester_id column must be
// included in deleteTesterCompletely's batch. The set of tables is found by
// introspecting the schema module at runtime, not hard-coded, so a new
// tester-linked table added without updating the delete batch fails this
// test automatically. Needs a real DATABASE_URL with network access; skipped
// where that's not available (e.g. this sandbox).
const hasDb = !!process.env.DATABASE_URL;

type TesterLinkedTable = {
  table: PgTable;
  testerIdKey: string;
  columns: Record<string, PgColumn>;
};

function discoverTesterLinkedTables(): TesterLinkedTable[] {
  const found: TesterLinkedTable[] = [];
  for (const value of Object.values(schema)) {
    if (!is(value, PgTable)) continue;
    const columns = getTableColumns(value) as Record<string, PgColumn>;
    const testerIdEntry = Object.entries(columns).find(
      ([, col]) => col.name === "tester_id"
    );
    if (testerIdEntry) {
      found.push({ table: value, testerIdKey: testerIdEntry[0], columns });
    }
  }
  return found;
}

// Generic filler for any other NOT NULL column with no default, so a row
// can be inserted without knowing each table's shape in advance.
function fillerFor(col: PgColumn): unknown {
  const columnType = (col as unknown as { columnType: string }).columnType;
  if (columnType === "PgUUID") return randomUUID();
  if (columnType === "PgDate" || columnType === "PgDateString") return "2026-01-01";
  if (columnType === "PgTimestamp") return new Date();
  switch (col.dataType) {
    case "string":
      return "test-value";
    case "number":
      return 0;
    case "boolean":
      return false;
    case "json":
      return {};
    default:
      return null;
  }
}

// Maps each column name on a table to the table name it references, for
// any foreign key besides tester_id — so a dependent row (e.g. refills ->
// meals) gets a real id instead of a random one that would violate the FK.
function foreignKeyTargets(table: PgTable): Record<string, string> {
  const targets: Record<string, string> = {};
  for (const fk of getTableConfig(table).foreignKeys) {
    const ref = fk.reference();
    const foreignTableName = getTableName(ref.foreignTable);
    ref.columns.forEach((col, i) => {
      targets[col.name] = foreignTableName;
      void i;
    });
  }
  return targets;
}

describe.skipIf(!hasDb)("deleting a tester removes every row that references them", () => {
  it("leaves no row behind in any table with a tester_id column", async () => {
    const tables = discoverTesterLinkedTables();
    // Sanity check: this must find real tables, not silently pass on none.
    expect(tables.length).toBeGreaterThan(0);

    const tester = await createTester(`TESTDEL-${Date.now()}`, "Delete Me");
    const insertedIdByTable: Record<string, string> = { testers: tester.id };

    for (const { table, testerIdKey, columns } of tables) {
      const fkTargets = foreignKeyTargets(table);
      const row: Record<string, unknown> = {};
      for (const [key, col] of Object.entries(columns)) {
        if (key === testerIdKey) {
          row[key] = tester.id;
        } else if (!col.hasDefault && col.notNull) {
          const targetTable = fkTargets[col.name];
          row[key] =
            targetTable && insertedIdByTable[targetTable]
              ? insertedIdByTable[targetTable]
              : fillerFor(col);
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [inserted] = await (db.insert(table) as any).values(row).returning();
      if (inserted?.id) insertedIdByTable[getTableName(table)] = inserted.id;
    }

    await deleteTesterCompletely(tester.id);

    for (const { table, testerIdKey } of tables) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const column = (table as any)[testerIdKey];
      const rows = await db.select().from(table).where(eq(column, tester.id));
      expect(rows.length).toBe(0);
    }
  });
});
