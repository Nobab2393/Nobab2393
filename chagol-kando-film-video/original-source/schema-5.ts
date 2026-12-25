import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// Audience poll for the closing question: "দোষ কার বেশি?"
export const pollVotes = pgTable("poll_votes", {
  id: serial("id").primaryKey(),
  choice: text("choice").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const pollComments = pgTable("poll_comments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  body: text("body").notNull(),
  likes: integer("likes").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
