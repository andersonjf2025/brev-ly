import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Link2 } from 'lucide-react'
import { api } from '../lib/axios'

export function Redirect() {
  const { shortUrl } = useParams<{ shortUrl: string }>()
  const navigate = useNavigate()
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const hasProcessed = useRef(false)

  useEffect(() => {
    if (!shortUrl || hasProcessed.current) return
    hasProcessed.current = true

    async function handleRedirect() {
      try {
        const { data } = await api.get(`/links/${shortUrl}`)
        setOriginalUrl(data.originalUrl)

        await api.patch(`/links/${data.id}/access`)
        window.location.href = data.originalUrl
      } catch {
        navigate('/url/not-found', { replace: true })
      }
    }

    handleRedirect()
  }, [shortUrl, navigate])

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-[580px] rounded-lg bg-gray-100 px-6 py-12 text-center shadow-xs md:px-12 md:py-16">
        <Link2 className="mx-auto mb-6 h-12 w-12 text-blue-base stroke-[2.5]" />

        <h1 className="mb-6 text-2xl font-bold text-gray-600">
          Redirecionando...
        </h1>

        <p className="text-sm font-semibold text-gray-500">
          O link será aberto automaticamente em alguns instantes.
        </p>
        <p className="mt-1 text-sm font-semibold text-gray-500">
          Não foi redirecionado?{' '}
          <a
            href={originalUrl ?? '/'}
            className="text-blue-base underline hover:text-blue-dark"
          >
            Acesse aqui
          </a>
        </p>
      </div>
    </div>
  )
}
