/**
 * Compares two semver-like versions. Build metadata is ignored and pre-release
 * tags sort before their release. Returns -1, 0 or 1.
 */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const parse = (value: string) => {
    const cleaned = value.trim().replace(/^v/i, '')
    const [withoutBuild] = cleaned.split('+')
    const [core = '0', prerelease = ''] = (withoutBuild ?? '0').split('-')
    const numbers = core
      .split('.')
      .slice(0, 4)
      .map((part) => {
        const parsed = Number.parseInt(part, 10)
        return Number.isFinite(parsed) ? parsed : 0
      })
    while (numbers.length < 4) numbers.push(0)
    return { numbers, prerelease }
  }

  const left = parse(a)
  const right = parse(b)

  for (let index = 0; index < 4; index += 1) {
    const leftPart = left.numbers[index] ?? 0
    const rightPart = right.numbers[index] ?? 0
    if (leftPart !== rightPart) return leftPart > rightPart ? 1 : -1
  }

  if (left.prerelease === right.prerelease) return 0
  if (left.prerelease === '') return 1
  if (right.prerelease === '') return -1
  return left.prerelease > right.prerelease ? 1 : -1
}
