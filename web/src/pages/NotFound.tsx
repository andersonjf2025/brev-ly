import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-[580px] rounded-lg bg-gray-100 px-6 py-12 text-center shadow-xs md:px-12 md:py-16">
        <p className="mb-6 text-6xl font-bold tracking-tight text-blue-base">
          404
        </p>

        <h1 className="mb-6 text-2xl font-bold text-gray-600">
          Link não encontrado
        </h1>

        <p className="text-sm font-semibold text-gray-500">
          O link que você está tentando acessar não existe, foi removido ou é
          uma URL inválida. Saiba mais em{' '}
          <Link to="/" className="text-blue-base underline hover:text-blue-dark">
            brev.ly
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
