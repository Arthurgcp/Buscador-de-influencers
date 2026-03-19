import { readFile } from 'fs/promises'
import path from 'path'

/**
 * Lê um arquivo JSON do diretório manifests/ e retorna o objeto parsed.
 * Roda apenas no servidor (Node.js runtime).
 */
export async function readManifestWorkflow(filename: string): Promise<Record<string, unknown>> {
  const filePath = path.join(process.cwd(), 'manifests', filename)
  const raw = await readFile(filePath, 'utf-8')
  return JSON.parse(raw)
}

export async function readManifest() {
  return readManifestWorkflow('manifest.json')
}
