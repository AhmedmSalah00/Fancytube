import { app, net } from 'electron'
import { REPOSITORY_URL } from '@shared/ipc'
import type { UpdateCheckResult } from '@shared/types'
import { compareVersions } from '@shared/version'

const RELEASE_API_URL = 'https://api.github.com/repos/AhmedmSalah00/Fancytube/releases/latest'

interface GitHubRelease {
  tag_name?: unknown
  html_url?: unknown
  draft?: unknown
  prerelease?: unknown
}

function baseResult(): Pick<UpdateCheckResult, 'currentVersion' | 'checkedAt'> {
  return {
    currentVersion: app.getVersion(),
    checkedAt: Date.now()
  }
}

/**
 * Checks the repository's latest published GitHub Release. This only reports
 * availability; downloading and installing updates arrives in milestone 7.
 */
export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const base = baseResult()

  try {
    const response = await net.fetch(RELEASE_API_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `Fancytube/${base.currentVersion}`
      }
    })

    if (response.status === 404) {
      return {
        ...base,
        status: 'no-releases',
        releaseUrl: `${REPOSITORY_URL}/releases`
      }
    }

    if (!response.ok) {
      return {
        ...base,
        status: 'error',
        message: `GitHub responded with HTTP ${response.status}.`
      }
    }

    const data = (await response.json()) as GitHubRelease
    if (typeof data.tag_name !== 'string' || data.tag_name.trim().length === 0) {
      return {
        ...base,
        status: 'no-releases',
        releaseUrl: `${REPOSITORY_URL}/releases`
      }
    }

    const latestVersion = data.tag_name.trim().replace(/^v/i, '')
    const releaseUrl =
      typeof data.html_url === 'string' && data.html_url.length > 0
        ? data.html_url
        : `${REPOSITORY_URL}/releases`

    if (compareVersions(latestVersion, base.currentVersion) > 0) {
      return {
        ...base,
        status: 'update-available',
        latestVersion,
        releaseUrl
      }
    }

    return {
      ...base,
      status: 'up-to-date',
      latestVersion,
      releaseUrl
    }
  } catch (error) {
    return {
      ...base,
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown network error.'
    }
  }
}
