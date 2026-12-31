/** Vault SQLite database layer. */
import Database from 'better-sqlite3'
import { join } from 'node:path'
import type { VaultFile } from '@shared/vault'

export class VaultDatabase {
  private readonly db: Database.Database

  constructor(vaultPath: string) {
    const dbPath = join(vaultPath, 'vault.db')
    this.db = new Database(dbPath)
    this.init()
  }

  private init(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS files (
        id TEXT PRIMARY KEY,
        path TEXT NOT NULL,
        originalPath TEXT NOT NULL,
        title TEXT NOT NULL,
        artist TEXT,
        duration INTEGER NOT NULL,
        size INTEGER NOT NULL,
        mimeType TEXT NOT NULL,
        isVideo INTEGER NOT NULL,
        addedAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS recovery (
        question TEXT PRIMARY KEY,
        answerHash TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS metadata (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `)
  }

  addFile(file: VaultFile): void {
    const stmt = this.db.prepare(`
      INSERT INTO files (id, path, originalPath, title, artist, duration, size, mimeType, isVideo, addedAt)
      VALUES (@id, @path, @originalPath, @title, @artist, @duration, @size, @mimeType, @isVideo, @addedAt)
    `)
    stmt.run({
      id: file.id,
      path: file.path,
      originalPath: file.originalPath,
      title: file.title,
      artist: file.artist || null,
      duration: file.duration,
      size: file.size,
      mimeType: file.mimeType,
      isVideo: file.isVideo ? 1 : 0,
      addedAt: file.addedAt
    })
  }

  getFile(id: string): VaultFile | undefined {
    const row = this.db.prepare('SELECT * FROM files WHERE id = ?').get(id) as Record<string, unknown> | undefined
    if (!row) return undefined

    return {
      id: row.id as string,
      path: row.path as string,
      originalPath: row.originalPath as string,
      title: row.title as string,
      artist: row.artist as string | null,
      duration: row.duration as number,
      size: row.size as number,
      mimeType: row.mimeType as string,
      isVideo: (row.isVideo as number) === 1,
      addedAt: row.addedAt as number
    }
  }

  getAllFiles(): VaultFile[] {
    const rows = this.db.prepare('SELECT * FROM files ORDER BY addedAt DESC').all()
    return rows.map(row => {
      const r = row as Record<string, unknown>
      return {
        id: r.id as string,
        path: r.path as string,
        originalPath: r.originalPath as string,
        title: r.title as string,
        artist: r.artist as string | null,
        duration: r.duration as number,
        size: r.size as number,
        mimeType: r.mimeType as string,
        isVideo: (r.isVideo as number) === 1,
        addedAt: r.addedAt as number
      }
    })
  }

  removeFile(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM files WHERE id = ?')
    return stmt.run(id).changes > 0
  }

  clearFiles(): void {
    this.db.prepare('DELETE FROM files').run()
  }

  setSetting(key: string, value: string): void {
    this.db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
  }

  getSetting(key: string): string | undefined {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as Record<string, string> | undefined
    return row?.value
  }

  setRecoveryQuestion(question: string, answerHash: string): void {
    this.db.prepare('INSERT OR REPLACE INTO recovery (question, answerHash) VALUES (?, ?)').run(question, answerHash)
  }

  getRecoveryQuestion(): { question: string; answerHash: string } | undefined {
    const row = this.db.prepare('SELECT question, answerHash FROM recovery').get() as { question: string; answerHash: string } | undefined
    if (!row) return undefined
    return { question: row.question, answerHash: row.answerHash }
  }

  destroy(): void {
    this.db.close()
  }
}