import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { desc, eq, sql } from 'drizzle-orm'
import { db, pg } from '../db'
import { links } from '../db/schema'
import { uploadCsvToStorage } from '../storage/r2'

export async function linksRoutes(app: FastifyInstance) {
  // 1. Criar link (POST /links)
  app.post('/links', async (request, reply) => {
    const createLinkSchema = z.object({
      originalUrl: z.url({ message: 'Informe uma URL válida.' }),
      shortUrl: z
        .string()
        .min(3, { message: 'Mínimo de 3 caracteres.' })
        .regex(/^[a-z0-9-]+$/, {
          message: 'Use apenas letras minúsculas, números e hífens.',
        }),
    })

    const parsed = createLinkSchema.safeParse(request.body)

    if (!parsed.success) {
      return reply.status(400).send({
        message: 'Dados inválidos.',
        issues: parsed.error.flatten().fieldErrors,
      })
    }

    const { originalUrl, shortUrl } = parsed.data

    const existing = await db.query.links.findFirst({
      where: eq(links.shortUrl, shortUrl),
    })

    if (existing) {
      return reply.status(409).send({
        message: 'Essa URL encurtada já está em uso.',
      })
    }

    const [createdLink] = await db
      .insert(links)
      .values({ originalUrl, shortUrl })
      .returning()

    return reply.status(201).send(createdLink)
  })

  // 2. Listar todos os links (GET /links)
  app.get('/links', async (_request, reply) => {
    const allLinks = await db
      .select()
      .from(links)
      .orderBy(desc(links.createdAt))

    return reply.status(200).send({ links: allLinks })
  })

  // 3. Buscar URL original pelo shortUrl (GET /links/:shortUrl)
  app.get('/links/:shortUrl', async (request, reply) => {
    const paramsSchema = z.object({
      shortUrl: z.string().min(1),
    })

    const { shortUrl } = paramsSchema.parse(request.params)

    const link = await db.query.links.findFirst({
      where: eq(links.shortUrl, shortUrl),
    })

    if (!link) {
      return reply.status(404).send({ message: 'Link não encontrado.' })
    }

    return reply.status(200).send(link)
  })

  // 4. Incrementar quantidade de acessos (PATCH /links/:id/access)
  app.patch('/links/:id/access', async (request, reply) => {
    const paramsSchema = z.object({
      id: z.string().min(1),
    })

    const { id } = paramsSchema.parse(request.params)

    const [updatedLink] = await db
      .update(links)
      .set({
        accessCount: sql`${links.accessCount} + 1`,
      })
      .where(eq(links.id, id))
      .returning()

    if (!updatedLink) {
      return reply.status(404).send({ message: 'Link não encontrado.' })
    }

    return reply.status(200).send(updatedLink)
  })

  // 5. Deletar link (DELETE /links/:id)
  app.delete('/links/:id', async (request, reply) => {
    const paramsSchema = z.object({
      id: z.string().min(1),
    })

    const { id } = paramsSchema.parse(request.params)

    const [deletedLink] = await db
      .delete(links)
      .where(eq(links.id, id))
      .returning()

    if (!deletedLink) {
      return reply.status(404).send({ message: 'Link não encontrado.' })
    }

    return reply.status(204).send()
  })

  // 6. Exportar relatório CSV para CDN via cursor (POST /links/exports)
  app.post('/links/exports', async (_request, reply) => {
    const { sql: querySql, params } = db
      .select({
        originalUrl: links.originalUrl,
        shortUrl: links.shortUrl,
        accessCount: links.accessCount,
        createdAt: links.createdAt,
      })
      .from(links)
      .orderBy(desc(links.createdAt))
      .toSQL()

    const cursor = pg.unsafe(querySql, params as string[]).cursor(50)

    const csvRows: string[] = [
      'Original URL,Short URL,Access Count,Created At',
    ]

    for await (const rows of cursor) {
      for (const row of rows) {
        const escapedOriginalUrl = `"${String(row.original_url).replace(/"/g, '""')}"`
        const createdAtIso = new Date(row.created_at).toISOString()
        csvRows.push(
          `${escapedOriginalUrl},${row.short_url},${row.access_count},${createdAtIso}`
        )
      }
    }

    const csvContent = csvRows.join('\n')
    const { reportUrl } = await uploadCsvToStorage(csvContent)

    return reply.status(200).send({ reportUrl })
  })
}