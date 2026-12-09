import fastify from 'fastify'
import cors from '@fastify/cors'
import { env } from './env'
import { linksRoutes } from './routes/links'

const app = fastify()

app.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
})

app.register(linksRoutes)

app.setErrorHandler((error, _request, reply) => {
  console.error(error)
  return reply.status(500).send({ message: 'Erro interno do servidor.' })
})

app
  .listen({
    host: '0.0.0.0',
    port: env.PORT,
  })
  .then(() => {
    console.log(`HTTP server running on http://localhost:${env.PORT}`)
  })