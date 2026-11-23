import { readFile } from "node:fs/promises";
import { openAzureDatabase } from "../src/data/azure.mjs";
import { database, seed, seedExpansion } from "../src/data/db.mjs";

try {
  const migration = await readFile(new URL("../database/azure/001-schema.sql", import.meta.url), "utf8");
  const batches = migration.split(/^\s*GO\s*$/gim).map(batch => batch.trim()).filter(Boolean);
  const binding = await openAzureDatabase();
  try {
    const created = await binding.migrate(batches);
    const db = database(binding);
    await seed(db);
    await seedExpansion(db);
    const info = await db.first(`
      SELECT DB_NAME() AS databaseName,
        (SELECT COUNT(*) FROM courses) AS courses,
        (SELECT COUNT(*) FROM lessons) AS lessons`);
    console.log(created ? "Azure SQL schema created." : "Azure SQL schema already initialized.");
    console.log(`Database: ${info.databaseName}. Courses: ${info.courses}. Lessons: ${info.lessons}.`);
  } finally {
    await binding.close();
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
