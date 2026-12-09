import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Link2,
  Copy,
  Trash2,
  Download,
  AlertTriangle,
  Loader2,
  Check,
} from 'lucide-react'
import { AxiosError } from 'axios'
import { api } from '../lib/axios'
import type { LinkItem } from '../types/link'

const createLinkSchema = z.object({
  originalUrl: z.url({ message: 'Informe uma url válida.' }),
  shortUrl: z
    .string()
    .min(3, { message: 'Informe uma url minúscula e sem espaço/caracter especial.' })
    .regex(/^[a-z0-9-]+$/, {
      message: 'Informe uma url minúscula e sem espaço/caracter especial.',
    }),
})

type CreateLinkFormData = z.infer<typeof createLinkSchema>

export function Home() {
  const queryClient = useQueryClient()
  const [apiError, setApiError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const frontendUrl = (import.meta.env.VITE_FRONTEND_URL || window.location.origin).replace(/\/$/, '')
  const displayHost = frontendUrl.replace(/^https?:\/\//, '')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateLinkFormData>({
    resolver: zodResolver(createLinkSchema),
  })

  const { data: links = [], isLoading } = useQuery<LinkItem[]>({
    queryKey: ['links'],
    queryFn: async () => {
      const response = await api.get('/links')
      return response.data.links
    },
  })

  const createLinkMutation = useMutation({
    mutationFn: async (data: CreateLinkFormData) => {
      const response = await api.post('/links', data)
      return response.data
    },
    onSuccess: () => {
      setApiError(null)
      reset()
      queryClient.invalidateQueries({ queryKey: ['links'] })
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      setApiError(error.response?.data?.message || 'Erro ao cadastrar o link.')
    },
  })

  const deleteLinkMutation = useMutation({
    mutationFn: async (id: string) => {
      setDeletingId(id)
      await api.delete(`/links/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links'] })
    },
    onSettled: () => {
      setDeletingId(null)
    },
  })

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/links/exports')
      return response.data as { reportUrl: string }
    },
    onSuccess: ({ reportUrl }) => {
      const anchor = document.createElement('a')
      anchor.href = reportUrl
      anchor.download = 'links-brevly.csv'
      anchor.target = '_blank'
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)
    },
    onError: () => {
      alert('Não foi possível exportar o CSV. Verifique as credenciais do Cloudflare R2 no servidor.')
    },
  })

  function handleCopy(id: string, shortUrl: string) {
    navigator.clipboard.writeText(`${frontendUrl}/${shortUrl}`)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  function handleDelete(id: string, shortUrl: string) {
    if (window.confirm(`Você realmente quer apagar o link ${shortUrl}?`)) {
      deleteLinkMutation.mutate(id)
    }
  }

  return (
    <div className="min-h-screen px-4 py-8 md:py-16">
      <div className="mx-auto max-w-[980px]">
        <header className="mb-6 flex items-center justify-center md:justify-start">
          <div className="flex items-center gap-2 text-blue-base font-bold text-2xl tracking-tight">
            <Link2 className="h-7 w-7 stroke-[2.5]" />
            <span>brev.ly</span>
          </div>
        </header>

        <main className="grid grid-cols-1 gap-5 md:grid-cols-[380px_1fr] items-start">
          <section className="rounded-lg bg-gray-100 p-6 md:p-8 shadow-xs">
            <h1 className="mb-5 text-lg font-bold text-gray-600">Novo link</h1>

            <form
              onSubmit={handleSubmit((data) => createLinkMutation.mutate(data))}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="originalUrl"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-gray-500"
                >
                  Link original
                </label>
                <input
                  id="originalUrl"
                  type="text"
                  placeholder="www.exemplo.com.br"
                  {...register('originalUrl')}
                  className={`w-full rounded-lg border px-4 py-3 text-sm text-gray-600 placeholder:text-gray-400 outline-none transition-colors ${
                    errors.originalUrl
                      ? 'border-danger focus:border-danger'
                      : 'border-gray-300 focus:border-blue-base'
                  }`}
                />
                {errors.originalUrl && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <AlertTriangle className="h-3.5 w-3.5 text-danger shrink-0" />
                    <span>{errors.originalUrl.message}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="shortUrl"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-gray-500"
                >
                  Link encurtado
                </label>
                <div
                  className={`flex items-center rounded-lg border px-4 py-3 text-sm transition-colors ${
                    errors.shortUrl
                      ? 'border-danger focus-within:border-danger'
                      : 'border-gray-300 focus-within:border-blue-base'
                  }`}
                >
                  <span className="text-gray-400 select-none">{displayHost}/</span>
                  <input
                    id="shortUrl"
                    type="text"
                    {...register('shortUrl')}
                    className="w-full bg-transparent text-gray-600 outline-none"
                  />
                </div>
                {errors.shortUrl && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <AlertTriangle className="h-3.5 w-3.5 text-danger shrink-0" />
                    <span>{errors.shortUrl.message}</span>
                  </p>
                )}
              </div>

              {apiError && (
                <p className="flex items-center gap-1.5 rounded-md bg-danger/10 p-2.5 text-xs text-danger">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{apiError}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={createLinkMutation.isPending}
                className="mt-2 flex w-full cursor-pointer items-center justify-center rounded-lg bg-blue-base px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createLinkMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  'Salvar link'
                )}
              </button>
            </form>
          </section>

          <section className="rounded-lg bg-gray-100 p-6 md:p-8 shadow-xs">
            <div className="mb-5 flex items-center justify-between border-b border-gray-200 pb-4">
              <h2 className="text-lg font-bold text-gray-600">Meus links</h2>

              <button
                type="button"
                disabled={links.length === 0 || exportCsvMutation.isPending}
                onClick={() => exportCsvMutation.mutate()}
                className="flex cursor-pointer items-center gap-1.5 rounded-md bg-gray-200 px-3 py-2 text-xs font-semibold text-gray-500 transition-colors hover:border-blue-base hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exportCsvMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>Baixar CSV</span>
              </button>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <Loader2 className="mb-2 h-7 w-7 animate-spin text-blue-base" />
                <span className="text-xs uppercase tracking-wider">Carregando links...</span>
              </div>
            ) : links.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Link2 className="mb-3 h-8 w-8 text-gray-400" />
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Ainda não existem links cadastrados
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200 max-h-[480px] overflow-y-auto pr-1">
                {links.map((link) => (
                  <li
                    key={link.id}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        href={`/${link.shortUrl}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-sm font-semibold text-blue-base hover:underline"
                      >
                        {displayHost}/{link.shortUrl}
                      </a>
                      <p className="truncate text-xs text-gray-500">{link.originalUrl}</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-xs text-gray-500">
                        {link.accessCount} {link.accessCount === 1 ? 'acesso' : 'acessos'}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Copiar link"
                          onClick={() => handleCopy(link.id, link.shortUrl)}
                          className="cursor-pointer rounded-md bg-gray-200 p-2 text-gray-600 transition-colors hover:bg-gray-300"
                        >
                          {copiedId === link.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          title="Excluir link"
                          disabled={deletingId === link.id}
                          onClick={() => handleDelete(link.id, link.shortUrl)}
                          className="cursor-pointer rounded-md bg-gray-200 p-2 text-gray-600 transition-colors hover:bg-gray-300 disabled:opacity-50"
                        >
                          {deletingId === link.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
