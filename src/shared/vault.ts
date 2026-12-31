/** Shared Vault types. */

export type VaultStatus = 'locked' | 'unlocked' | 'setup' | 'error'

export interface VaultState {
  status: VaultStatus
  initialized: boolean
  files: VaultFile[]
  error?: string
  setupStep?: 1 | 2 | 3 // 1=PIN, 2=repeat, 3=recovery
}

export interface VaultFile {
  id: string
  path: string // encrypted path in vault
  originalPath: string
  title: string
  artist?: string | null
  duration: number
  size: number
  mimeType: string
  isVideo: boolean
  addedAt: number
}

export interface VaultSetupRequest {
  pin: string
  confirmPin: string
  recoveryQuestion: string
  recoveryAnswer: string
}

export interface VaultUnlockRequest {
  pin: string
}

export interface VaultChangePinRequest {
  currentPin: string
  newPin: string
  confirmNewPin: string
}

export interface VaultRecoveryRequest {
  answer: string
}

export const RECOVERY_QUESTION_MIN_LENGTH = 10
export const PIN_LENGTH = 6
export const PIN_MIN_DIFFERENT_DIGITS = 3 // At least 3 different digits required
export const AUTO_LOCK_TIMEOUT_MS = 5 * 60 * 1000 // 5 minutes

export interface VaultIPC {
  getStatus: () => Promise<VaultState>
  setup: (request: VaultSetupRequest) => Promise<{ success: boolean; error?: string }>
  unlock: (request: VaultUnlockRequest) => Promise<{ success: boolean; error?: string }>
  lock: () => Promise<void>
  changePin: (request: VaultChangePinRequest) => Promise<{ success: boolean; error?: string }>
  recover: (request: VaultRecoveryRequest) => Promise<{ success: boolean; error?: string }>
  chooseFiles: () => Promise<string[]>
  exportFile: (fileId: string) => Promise<string | null>
  removeFile: (fileId: string, deleteFile: boolean) => Promise<boolean>
  onDeleteFile: (callback: (fileId: string) => void) => () => void
}