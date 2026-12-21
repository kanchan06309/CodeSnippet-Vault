import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default(''),
    bio: text('bio').notNull().default(''),
    defaultLanguage: text('default_language').notNull().default('typescript'),
    editorFontSize: integer('editor_font_size').notNull().default(14),
    editorTabSize: integer('editor_tab_size').notNull().default(2),
    avatarUrl: text('avatar_url').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('profiles_uid_idx').on(table.uid)],
);

export const snippets = pgTable(
  'snippets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    language: text('language').notNull(),
    code: text('code').notNull(),
    isFavorite: boolean('is_favorite').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('snippets_user_id_idx').on(table.userId),
    index('snippets_user_language_idx').on(table.userId, table.language),
    index('snippets_user_favorite_idx').on(table.userId, table.isFavorite),
    index('snippets_created_at_idx').on(table.createdAt),
  ],
);

export const tags = pgTable(
  'tags',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('tags_user_name_unique_idx').on(table.userId, table.name),
    index('tags_user_id_idx').on(table.userId),
  ],
);

export const snippetTags = pgTable(
  'snippet_tags',
  {
    snippetId: integer('snippet_id')
      .references(() => snippets.id, { onDelete: 'cascade' })
      .notNull(),
    tagId: integer('tag_id')
      .references(() => tags.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.snippetId, table.tagId] }),
    index('snippet_tags_tag_id_idx').on(table.tagId),
  ],
);

export const profilesRelations = relations(profiles, ({ many }) => ({
  snippets: many(snippets),
  tags: many(tags),
}));

export const snippetsRelations = relations(snippets, ({ one, many }) => ({
  owner: one(profiles, {
    fields: [snippets.userId],
    references: [profiles.id],
  }),
  snippetTags: many(snippetTags),
}));

export const tagsRelations = relations(tags, ({ one, many }) => ({
  owner: one(profiles, {
    fields: [tags.userId],
    references: [profiles.id],
  }),
  snippetTags: many(snippetTags),
}));

export const snippetTagsRelations = relations(snippetTags, ({ one }) => ({
  snippet: one(snippets, {
    fields: [snippetTags.snippetId],
    references: [snippets.id],
  }),
  tag: one(tags, {
    fields: [snippetTags.tagId],
    references: [tags.id],
  }),
}));

export type ProfileRow = typeof profiles.$inferSelect;
export type SnippetRow = typeof snippets.$inferSelect;
export type TagRow = typeof tags.$inferSelect;
