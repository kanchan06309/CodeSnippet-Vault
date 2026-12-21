import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { profiles, snippets, snippetTags, tags, type ProfileRow } from './schema.ts';

function normalizeTags(rawTags: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of rawTags) {
    const normalized = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-_+.]/g, '')
      .slice(0, 32);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      cleaned.push(normalized);
    }
    if (cleaned.length >= 12) break;
  }
  return cleaned;
}

export async function upsertProfileFromAuth(params: {
  uid: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<ProfileRow> {
  try {
    const fallbackName =
      params.displayName?.trim() || params.email.split('@')[0] || 'Developer';

    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, params.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      const nextEmail = params.email || current.email;
      const nextAvatar = current.avatarUrl || params.avatarUrl || '';
      if (nextEmail !== current.email || nextAvatar !== current.avatarUrl) {
        const [updated] = await db
          .update(profiles)
          .set({
            email: nextEmail,
            avatarUrl: nextAvatar,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, current.id))
          .returning();
        return updated;
      }
      return current;
    }

    const [created] = await db
      .insert(profiles)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: fallbackName,
        avatarUrl: params.avatarUrl || '',
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: params.email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database profile upsert failed:', error);
    throw new Error('Unable to load your profile right now.', { cause: error });
  }
}

export async function updateProfileSettings(
  profileId: number,
  data: {
    displayName: string;
    bio: string;
    defaultLanguage: string;
    editorFontSize: number;
    editorTabSize: number;
  },
): Promise<ProfileRow> {
  try {
    const [updated] = await db
      .update(profiles)
      .set({
        displayName: data.displayName,
        bio: data.bio,
        defaultLanguage: data.defaultLanguage,
        editorFontSize: data.editorFontSize,
        editorTabSize: data.editorTabSize,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId))
      .returning();

    if (!updated) {
      throw new Error('Profile not found.');
    }
    return updated;
  } catch (error) {
    console.error('Database profile update failed:', error);
    throw new Error('Unable to save profile settings right now.', { cause: error });
  }
}

async function attachTagsToSnippets(
  snippetRows: Array<typeof snippets.$inferSelect>,
) {
  if (snippetRows.length === 0) return [];
  const snippetIds = snippetRows.map((row) => row.id);

  const relationsRows = await db
    .select({
      snippetId: snippetTags.snippetId,
      tagName: tags.name,
    })
    .from(snippetTags)
    .innerJoin(tags, eq(snippetTags.tagId, tags.id))
    .where(inArray(snippetTags.snippetId, snippetIds))
    .orderBy(tags.name);

  const tagMap = new Map<number, string[]>();
  for (const rel of relationsRows) {
    const existing = tagMap.get(rel.snippetId);
    if (existing) {
      existing.push(rel.tagName);
    } else {
      tagMap.set(rel.snippetId, [rel.tagName]);
    }
  }

  return snippetRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    language: row.language,
    code: row.code,
    isFavorite: row.isFavorite,
    tags: tagMap.get(row.id) ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function listSnippetsForUser(
  profileId: number,
  filters: {
    search?: string;
    language?: string;
    favoriteOnly?: boolean;
    tag?: string;
  },
) {
  try {
    const conditions = [eq(snippets.userId, profileId)];

    if (filters.language && filters.language !== 'all') {
      conditions.push(eq(snippets.language, filters.language.toLowerCase().trim()));
    }

    if (filters.favoriteOnly) {
      conditions.push(eq(snippets.isFavorite, true));
    }

    if (filters.search?.trim()) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(snippets.title, pattern),
          ilike(snippets.description, pattern),
          ilike(snippets.code, pattern),
          ilike(snippets.language, pattern),
        )!,
      );
    }

    if (filters.tag?.trim()) {
      const normalizedTag = filters.tag.trim().toLowerCase().replace(/^#+/, '');
      const matchingSnippetIds = await db
        .select({ snippetId: snippetTags.snippetId })
        .from(snippetTags)
        .innerJoin(tags, eq(snippetTags.tagId, tags.id))
        .where(and(eq(tags.userId, profileId), eq(tags.name, normalizedTag)));

      if (matchingSnippetIds.length === 0) {
        return [];
      }
      conditions.push(
        inArray(
          snippets.id,
          matchingSnippetIds.map((item) => item.snippetId),
        ),
      );
    }

    const rows = await db
      .select()
      .from(snippets)
      .where(and(...conditions))
      .orderBy(desc(snippets.updatedAt), desc(snippets.id));

    return await attachTagsToSnippets(rows);
  } catch (error) {
    console.error('Database snippet listing failed:', error);
    throw new Error('Unable to load snippets right now.', { cause: error });
  }
}

export async function getSnippetByIdForUser(profileId: number, snippetId: number) {
  try {
    const rows = await db
      .select()
      .from(snippets)
      .where(and(eq(snippets.id, snippetId), eq(snippets.userId, profileId)))
      .limit(1);

    if (rows.length === 0) return null;
    const [enriched] = await attachTagsToSnippets(rows);
    return enriched;
  } catch (error) {
    console.error('Database snippet read failed:', error);
    throw new Error('Unable to load snippet details right now.', { cause: error });
  }
}

export async function createSnippetForUser(
  profileId: number,
  input: {
    title: string;
    description: string;
    language: string;
    code: string;
    tags: string[];
    isFavorite: boolean;
  },
) {
  try {
    const cleanTags = normalizeTags(input.tags);

    const createdId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(snippets)
        .values({
          userId: profileId,
          title: input.title.trim(),
          description: input.description.trim(),
          language: input.language.toLowerCase().trim(),
          code: input.code,
          isFavorite: input.isFavorite,
          updatedAt: new Date(),
        })
        .returning({ id: snippets.id });

      if (cleanTags.length > 0) {
        await tx
          .insert(tags)
          .values(cleanTags.map((name) => ({ userId: profileId, name })))
          .onConflictDoNothing({ target: [tags.userId, tags.name] });

        const tagRows = await tx
          .select({ id: tags.id })
          .from(tags)
          .where(and(eq(tags.userId, profileId), inArray(tags.name, cleanTags)));

        if (tagRows.length > 0) {
          await tx
            .insert(snippetTags)
            .values(
              tagRows.map((tag) => ({
                snippetId: inserted.id,
                tagId: tag.id,
              })),
            )
            .onConflictDoNothing();
        }
      }

      return inserted.id;
    });

    return await getSnippetByIdForUser(profileId, createdId);
  } catch (error) {
    console.error('Database snippet create failed:', error);
    throw new Error('Unable to save snippet right now.', { cause: error });
  }
}

export async function updateSnippetForUser(
  profileId: number,
  snippetId: number,
  input: {
    title: string;
    description: string;
    language: string;
    code: string;
    tags: string[];
    isFavorite: boolean;
  },
) {
  try {
    const cleanTags = normalizeTags(input.tags);

    const updatedId = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(snippets)
        .set({
          title: input.title.trim(),
          description: input.description.trim(),
          language: input.language.toLowerCase().trim(),
          code: input.code,
          isFavorite: input.isFavorite,
          updatedAt: new Date(),
        })
        .where(and(eq(snippets.id, snippetId), eq(snippets.userId, profileId)))
        .returning({ id: snippets.id });

      if (!updated) return null;

      await tx.delete(snippetTags).where(eq(snippetTags.snippetId, snippetId));

      if (cleanTags.length > 0) {
        await tx
          .insert(tags)
          .values(cleanTags.map((name) => ({ userId: profileId, name })))
          .onConflictDoNothing({ target: [tags.userId, tags.name] });

        const tagRows = await tx
          .select({ id: tags.id })
          .from(tags)
          .where(and(eq(tags.userId, profileId), inArray(tags.name, cleanTags)));

        if (tagRows.length > 0) {
          await tx
            .insert(snippetTags)
            .values(
              tagRows.map((tag) => ({
                snippetId,
                tagId: tag.id,
              })),
            )
            .onConflictDoNothing();
        }
      }

      return updated.id;
    });

    if (updatedId === null) return null;
    return await getSnippetByIdForUser(profileId, updatedId);
  } catch (error) {
    console.error('Database snippet update failed:', error);
    throw new Error('Unable to update snippet right now.', { cause: error });
  }
}

export async function setSnippetFavoriteForUser(
  profileId: number,
  snippetId: number,
  isFavorite?: boolean,
) {
  try {
    const existing = await db
      .select({ id: snippets.id, isFavorite: snippets.isFavorite })
      .from(snippets)
      .where(and(eq(snippets.id, snippetId), eq(snippets.userId, profileId)))
      .limit(1);

    if (existing.length === 0) return null;
    const nextValue = typeof isFavorite === 'boolean' ? isFavorite : !existing[0].isFavorite;

    await db
      .update(snippets)
      .set({ isFavorite: nextValue, updatedAt: new Date() })
      .where(and(eq(snippets.id, snippetId), eq(snippets.userId, profileId)));

    return await getSnippetByIdForUser(profileId, snippetId);
  } catch (error) {
    console.error('Database favorite toggle failed:', error);
    throw new Error('Unable to update favorite status right now.', { cause: error });
  }
}

export async function deleteSnippetForUser(profileId: number, snippetId: number) {
  try {
    const [deleted] = await db
      .delete(snippets)
      .where(and(eq(snippets.id, snippetId), eq(snippets.userId, profileId)))
      .returning({ id: snippets.id });

    return Boolean(deleted);
  } catch (error) {
    console.error('Database snippet delete failed:', error);
    throw new Error('Unable to delete snippet right now.', { cause: error });
  }
}

export async function getTagsForUser(profileId: number) {
  try {
    const rows = await db
      .select({
        id: tags.id,
        name: tags.name,
        count: sql<number>`count(${snippetTags.snippetId})::int`,
      })
      .from(tags)
      .innerJoin(snippetTags, eq(tags.id, snippetTags.tagId))
      .innerJoin(snippets, eq(snippetTags.snippetId, snippets.id))
      .where(and(eq(tags.userId, profileId), eq(snippets.userId, profileId)))
      .groupBy(tags.id, tags.name)
      .orderBy(desc(sql`count(${snippetTags.snippetId})`), tags.name);

    return rows;
  } catch (error) {
    console.error('Database tags fetch failed:', error);
    throw new Error('Unable to load tags right now.', { cause: error });
  }
}

export async function getDashboardStatsForUser(profileId: number) {
  try {
    const [summary] = await db
      .select({
        totalSnippets: sql<number>`count(*)::int`,
        totalLanguages: sql<number>`count(distinct ${snippets.language})::int`,
        favoriteSnippets: sql<number>`count(*) filter (where ${snippets.isFavorite} = true)::int`,
      })
      .from(snippets)
      .where(eq(snippets.userId, profileId));

    const languageBreakdown = await db
      .select({
        language: snippets.language,
        count: sql<number>`count(*)::int`,
      })
      .from(snippets)
      .where(eq(snippets.userId, profileId))
      .groupBy(snippets.language)
      .orderBy(desc(sql`count(*)`), snippets.language)
      .limit(8);

    const recentRows = await db
      .select()
      .from(snippets)
      .where(eq(snippets.userId, profileId))
      .orderBy(desc(snippets.createdAt), desc(snippets.id))
      .limit(5);

    const userTags = await getTagsForUser(profileId);
    const recentSnippets = await attachTagsToSnippets(recentRows);

    return {
      totalSnippets: summary?.totalSnippets ?? 0,
      totalLanguages: summary?.totalLanguages ?? 0,
      favoriteSnippets: summary?.favoriteSnippets ?? 0,
      totalTags: userTags.length,
      languageBreakdown,
      recentSnippets,
    };
  } catch (error) {
    console.error('Database stats fetch failed:', error);
    throw new Error('Unable to load dashboard stats right now.', { cause: error });
  }
}
