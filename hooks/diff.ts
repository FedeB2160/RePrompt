/** Line diff by longest common subsequence: '  ' kept, '- ' removed, '+ ' added. Prompts are short, so O(n·m) is fine. */
export function lineDiff(a: string, b: string): string {
  const split = (t: string) => (t === '' ? [] : t.replace(/\r/g, '').split('\n'))
  const x = split(a)
  const y = split(b)
  // lcs[i][j] = length of the LCS of x[i..] and y[j..]
  const lcs = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      lcs[i]![j] = x[i] === y[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
    }
  }
  const out: string[] = []
  let i = 0
  let j = 0
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      out.push(`  ${x[i++]}`)
      j++
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) out.push(`- ${x[i++]}`)
    else out.push(`+ ${y[j++]}`)
  }
  while (i < x.length) out.push(`- ${x[i++]}`)
  while (j < y.length) out.push(`+ ${y[j++]}`)
  return out.join('\n')
}
