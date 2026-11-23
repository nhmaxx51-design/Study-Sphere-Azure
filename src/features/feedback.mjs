import { HttpError } from "../core/http.mjs";

export async function readFeedback(db, user) {
  const feedback = await db.first(`
    SELECT rating, comment, updated_at AS updatedAt FROM feedback_reviews WHERE user_id = ?`, user.id);
  return { feedback };
}

export async function saveFeedback(db, user, data, now) {
  const { rating, comment = "" } = data;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, "Choose a rating between one and five stars.");
  }
  if (typeof comment !== "string" || comment.length > 500 || comment.includes("\0")) {
    throw new HttpError(400, "Keep your comment within 500 characters.");
  }

  const trimmed = comment.trim();
  const upsert = db.dialect === "azure" ? `
    MERGE INTO feedback_reviews WITH (HOLDLOCK) AS feedback
    USING (SELECT ? AS user_id, ? AS rating, ? AS comment, ? AS updated_at) AS incoming
      ON feedback.user_id = incoming.user_id
    WHEN MATCHED THEN UPDATE
      SET rating = incoming.rating, comment = incoming.comment, updated_at = incoming.updated_at
    WHEN NOT MATCHED THEN INSERT (user_id, rating, comment, updated_at)
      VALUES (incoming.user_id, incoming.rating, incoming.comment, incoming.updated_at);
  ` : `
    INSERT INTO feedback_reviews (user_id, rating, comment, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET
      rating = excluded.rating, comment = excluded.comment, updated_at = excluded.updated_at`;
  await db.run(upsert, user.id, rating, trimmed, now);
  return { feedback: { rating, comment: trimmed, updatedAt: now } };
}

export async function feedbackReport(db) {
  const azure = db.dialect === "azure";
  const [summary, distribution, recent] = await Promise.all([
    db.first("SELECT COUNT(*) AS count, ROUND(AVG(CAST(rating AS FLOAT)), 1) AS average FROM feedback_reviews"),
    db.all("SELECT rating, COUNT(*) AS count FROM feedback_reviews GROUP BY rating"),
    db.all(`
      SELECT ${azure ? "TOP (12) " : ""}rating, comment, updated_at AS updatedAt FROM feedback_reviews
      ORDER BY updated_at DESC, user_id DESC ${azure ? "" : "LIMIT 12"}`),
  ]);
  const counts = new Map(distribution.map(row => [row.rating, row.count]));
  return {
    ...summary,
    distribution: [1, 2, 3, 4, 5].map(rating => ({ rating, count: counts.get(rating) ?? 0 })),
    recent,
  };
}
