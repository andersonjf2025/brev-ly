import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { randomUUID } from 'node:crypto'
import { env } from '../env'

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.CLOUDFLARE_ACCESS_KEY_ID,
    secretAccessKey: env.CLOUDFLARE_SECRET_ACCESS_KEY,
  },
})

export async function uploadCsvToStorage(csvContent: string) {
  const fileName = `${randomUUID()}.csv`

  await r2.send(
    new PutObjectCommand({
      Bucket: env.CLOUDFLARE_BUCKET,
      Key: fileName,
      Body: csvContent,
      ContentType: 'text/csv; charset=utf-8',
    })
  )

  const baseUrl = env.CLOUDFLARE_PUBLIC_URL.replace(/\/$/, '')
  return {
    reportUrl: `${baseUrl}/${fileName}`,
  }
}