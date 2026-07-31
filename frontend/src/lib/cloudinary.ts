import { authHeaders } from './supabase'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME

interface SignatureResponse {
  signature: string
  timestamp: number
  apiKey: string
  folder: string
}

async function getUploadSignature(folder: string): Promise<SignatureResponse> {
  const res = await fetch(`${apiBaseUrl}/api/uploads/signature?folder=${encodeURIComponent(folder)}`, {
    headers: await authHeaders(),
  })
  if (!res.ok) throw new Error('No se pudo obtener la firma de subida del backend')
  return res.json()
}

/** Best-effort: borra imágenes de Cloudinary por su public_id (usado al eliminar un traje). */
export async function deleteImages(publicIds: string[]) {
  if (publicIds.length === 0) return
  try {
    await fetch(`${apiBaseUrl}/api/uploads/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({ publicIds }),
    })
  } catch (err) {
    console.error('No se pudieron borrar las imágenes de Cloudinary:', err)
  }
}

/** Sube una imagen a Cloudinary usando una firma generada por el backend (mantiene el API secret fuera del cliente). */
export async function uploadImage(file: File, folder = 'trajes'): Promise<{ url: string; publicId: string }> {
  if (!cloudName) throw new Error('Falta VITE_CLOUDINARY_CLOUD_NAME en frontend/.env.local')

  const { signature, timestamp, apiKey, folder: signedFolder } = await getUploadSignature(folder)

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', apiKey)
  formData.append('timestamp', String(timestamp))
  formData.append('signature', signature)
  formData.append('folder', signedFolder)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.error?.message ?? 'Error al subir la imagen a Cloudinary')
  }

  const data = await res.json()
  return { url: data.secure_url as string, publicId: data.public_id as string }
}
