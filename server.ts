import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createSnippetForUser,
  deleteSnippetForUser,
  getDashboardStatsForUser,
  getSnippetByIdForUser,
  getTagsForUser,
  listSnippetsForUser,
  setSnippetFavoriteForUser,
  updateProfileSettings,
  updateSnippetForUser,
  upsertProfileFromAuth,
} from './src/db/vault.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env['PORT'] || 3000);
const isProd = process.env['NODE_ENV'] === 'production';

const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required').max(80),
  bio: z.string().trim().max(280).default(''),
  defaultLanguage: z.string().trim().min(1).max(32),
  editorFontSize: z.number().int().min(12).max(20),
  editorTabSize: z.number().int().refine((v) => v === 2 || v === 4, {
    message: 'Tab size must be 2 or 4',
  }),
});

const snippetSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  description: z.string().trim().max(1000).default(''),
  language: z.string().trim().min(1, 'Language is required').max(32),
  code: z.string().min(1, 'Code content is required').max(100000),
  tags: z.array(z.string().max(40)).max(20).default([]),
  isFavorite: z.boolean().default(false),
});

const favoritePatchSchema = z.object({
  isFavorite: z.boolean().optional(),
});

function parseIdParam(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return null;
  const num = Number(value);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

async function resolveProfile(req: AuthRequest) {
  const decoded = req.user!;
  return upsertProfileFromAuth({
    uid: decoded.uid,
    email: decoded.email ?? '',
    displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
    avatarUrl: typeof decoded.picture === 'string' ? decoded.picture : undefined,
  });
}

function serializeProfile(row: Awaited<ReturnType<typeof resolveProfile>>) {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    bio: row.bio,
    defaultLanguage: row.defaultLanguage,
    editorFontSize: row.editorFontSize,
    editorTabSize: row.editorTabSize,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await resolveProfile(req);
      res.json({ profile: serializeProfile(profile) });
    } catch (error) {
      console.error('GET /api/profile failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load profile' });
    }
  });

  app.put('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile payload' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const updated = await updateProfileSettings(profile.id, parsed.data);
      res.json({ profile: serializeProfile(updated) });
    } catch (error) {
      console.error('PUT /api/profile failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update profile' });
    }
  });

  app.get('/api/stats', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await resolveProfile(req);
      const stats = await getDashboardStatsForUser(profile.id);
      res.json(stats);
    } catch (error) {
      console.error('GET /api/stats failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load stats' });
    }
  });

  app.get('/api/tags', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await resolveProfile(req);
      const userTags = await getTagsForUser(profile.id);
      res.json({ tags: userTags });
    } catch (error) {
      console.error('GET /api/tags failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load tags' });
    }
  });

  app.get('/api/snippets', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await resolveProfile(req);
      const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
      const language = typeof req.query['language'] === 'string' ? req.query['language'] : undefined;
      const tag = typeof req.query['tag'] === 'string' ? req.query['tag'] : undefined;
      const favoriteOnly = req.query['favorite'] === 'true';

      const rows = await listSnippetsForUser(profile.id, {
        search,
        language,
        favoriteOnly,
        tag,
      });
      res.json({ snippets: rows });
    } catch (error) {
      console.error('GET /api/snippets failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load snippets' });
    }
  });

  app.get('/api/snippets/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    const snippetId = parseIdParam(req.params['id']);
    if (!snippetId) {
      res.status(400).json({ error: 'Invalid snippet ID' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const snippet = await getSnippetByIdForUser(profile.id, snippetId);
      if (!snippet) {
        res.status(404).json({ error: 'Snippet not found' });
        return;
      }
      res.json({ snippet });
    } catch (error) {
      console.error('GET /api/snippets/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load snippet' });
    }
  });

  app.post('/api/snippets', requireAuth, async (req: AuthRequest, res: Response) => {
    const parsed = snippetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid snippet payload' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const snippet = await createSnippetForUser(profile.id, parsed.data);
      res.status(201).json({ snippet });
    } catch (error) {
      console.error('POST /api/snippets failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create snippet' });
    }
  });

  app.put('/api/snippets/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    const snippetId = parseIdParam(req.params['id']);
    if (!snippetId) {
      res.status(400).json({ error: 'Invalid snippet ID' });
      return;
    }
    const parsed = snippetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid snippet payload' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const snippet = await updateSnippetForUser(profile.id, snippetId, parsed.data);
      if (!snippet) {
        res.status(404).json({ error: 'Snippet not found' });
        return;
      }
      res.json({ snippet });
    } catch (error) {
      console.error('PUT /api/snippets/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update snippet' });
    }
  });

  app.patch('/api/snippets/:id/favorite', requireAuth, async (req: AuthRequest, res: Response) => {
    const snippetId = parseIdParam(req.params['id']);
    if (!snippetId) {
      res.status(400).json({ error: 'Invalid snippet ID' });
      return;
    }
    const parsed = favoritePatchSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid favorite update payload' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const snippet = await setSnippetFavoriteForUser(profile.id, snippetId, parsed.data.isFavorite);
      if (!snippet) {
        res.status(404).json({ error: 'Snippet not found' });
        return;
      }
      res.json({ snippet });
    } catch (error) {
      console.error('PATCH /api/snippets/:id/favorite failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to toggle favorite' });
    }
  });

  app.delete('/api/snippets/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    const snippetId = parseIdParam(req.params['id']);
    if (!snippetId) {
      res.status(400).json({ error: 'Invalid snippet ID' });
      return;
    }
    try {
      const profile = await resolveProfile(req);
      const deleted = await deleteSnippetForUser(profile.id, snippetId);
      if (!deleted) {
        res.status(404).json({ error: 'Snippet not found' });
        return;
      }
      res.json({ deleted: true, id: snippetId });
    } catch (error) {
      console.error('DELETE /api/snippets/:id failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete snippet' });
    }
  });

  app.get('/api/export', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await resolveProfile(req);
      const rows = await listSnippetsForUser(profile.id, {});
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="codesnippet-vault-export.json"');
      res.json({
        exportedAt: new Date().toISOString(),
        account: profile.email,
        count: rows.length,
        snippets: rows,
      });
    } catch (error) {
      console.error('GET /api/export failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to export snippets' });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeSnippet Vault server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
