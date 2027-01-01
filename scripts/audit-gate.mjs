#!/usr/bin/env node
/**
 * Dependency audit gate (CI).
 *
 * `npm audit` has no ignore-list mechanism, so this script is the gate:
 * it fails unless every reported finding is a documented allowlist entry.
 *
 * Run: `node scripts/audit-gate.mjs` (CI runs it; the npm audit endpoint is
 * unreachable from the dev VM, so CI is the source of truth for results).
 */
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

/**
 * GHSA advisory ID -> why it is accepted.
 * Every `npm audit` finding must be listed here or the gate fails.
 * Adding an entry needs a written reason; removing one happens when the
 * underlying issue is fixed (e.g. the 31 Next.js entries left with E2's
 * upgrade to next 16.3.8).
 */
export const ALLOWLIST = {
  'GHSA-7RQJ-J65F-68WH':
    '@auth/core via next-auth v4 (critical): no patched release exists in the v4 line — fixed only in @auth/core 0.41.3 / 4.24.15 / 5.0.0-beta.32, which next-auth@4 cannot take. Auth stack is locked to v4; not practically exploitable here (single Google OAuth provider, no Email provider, app never deployed).',
  'GHSA-X445-F3H2-J279': '@auth/core via next-auth v4 (medium): same as above — no patched release in the v4 line.',
  'GHSA-XMF8-CVQR-RFGJ': '@auth/core via next-auth v4 (high): same as above — no patched release in the v4 line.',
  'GHSA-VFJ7-8CJW-P6XM':
    'braces@3.0.3 (high): no patched version exists — latest 3.0.3 is within the vulnerable range. Transitive via micromatch; build-time glob expansion only, never handles untrusted input at runtime.',
  'GHSA-GRV7-FG5C-XMJG': 'braces@3.0.3 (high): same as above — no patched version exists.',
  'GHSA-587H-7WMJ-H5PM':
    'vite@8.3.2 (high): launch-editor fs.existsSync bypass on Windows only. vite is present solely via vitest (test-time dev dependency); the repo never runs a vite dev server, and CI runs Linux, so the Windows dev-server attack surface is unreachable here. (Found 2026-10-21: issue #510.)',
  'GHSA-698V-4R3X-3VCV':
    'vite@8.3.2 (medium): launch-editor % escaping gap on Windows only — same as above: vitest-bundled, no dev server, Linux CI. (Found 2026-10-21: issue #510.)',
  'GHSA-R825-W8MM-5PXW':
    'vite@8.3.2 (medium): launch-editor CLI flag misinterpretation on Windows only — same as above: vitest-bundled, no dev server, Linux CI. (Found 2026-10-21: issue #510.)',
  'GHSA-3G3M-2FJR-6PW4':
    'glob@13.0.6 (availability only, CVE-2026-118773): AbortSignal cancellation bypass — an aborted async walk keeps reading directories in the background. Fixed in glob 14.0.2, but the only consumer is @sentry/bundler-plugins (^13.0.6, build-time Next.js/Sentry plugin); a major-version override would break that range. Not exploitable here: the app never calls glob with an AbortSignal or over attacker-controlled trees, and the advisory reports no confidentiality or integrity impact.',
  'GHSA-G3HV-75WG-M249':
    'minimatch@3.1.4 / 9.0.9 (DoS, CVE-2026-118764): pattern amplification in firstPhasePreProcess when an attacker supplies the glob pattern. Fixed in minimatch 11.0.1, but both copies are transitive lint-time-only deps (via @eslint/eslintrc and eslint-config-next/typescript-eslint); no runtime or user-input path feeds patterns to minimatch. Upgrading would mean major-bumping transitive eslint deps for a dev-tooling-only surface.',
  'GHSA-PH72-6QX5-M2GQ':
    'glob@14.0.9 (medium, CVE-2026-162270): includeChildMatches:false builds its internal ignore pattern from unescaped directory names, so a directory named with glob metacharacters can leak children or suppress siblings. Fixed in glob 15.0.5, but the only consumer is @sentry/bundler-plugins (^14.0.6, build-time Next.js/Sentry plugin); a major-version override would break that range. Not exploitable here: the plugin scans our own repo tree at build time, never attacker-influenced directory names. (Published 2026-12-30; found 2027-01-01 blocking PR #593.)',
  'GHSA-W4G8-MP59-HHC3':
    'glob@14.0.9 (low, CVE-2026-162268): childrenIgnored() is not checked for literal path prefixes, so patterns can return files from a subtree a custom IgnoreLike meant to exclude. Fixed in glob 15.0.14; same consumer and range problem as GHSA-PH72-6QX5-M2GQ above. Not exploitable here: build-time Sentry plugin with its own patterns, no custom IgnoreLike, no untrusted patterns. (Published 2026-12-31; found 2027-01-01 blocking PR #593.)',
}

const GHSA_RE = /GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}/gi

/**
 * Extract GHSA IDs from `npm audit --json` output.
 * Handles the npm v7+ `vulnerabilities` shape (advisory URLs in `via`) with
 * a fallback for the legacy numeric-keyed `advisories` shape.
 */
export function ghsaIdsFromAudit(audit) {
  const ids = new Set()
  const vulns = audit?.vulnerabilities ?? audit?.advisories ?? {}
  for (const vuln of Object.values(vulns)) {
    for (const via of vuln?.via ?? []) {
      if (typeof via !== 'object' || via === null) continue
      const m = typeof via.url === 'string' ? via.url.match(GHSA_RE) : null
      if (m) ids.add(m[0].toUpperCase())
    }
    if (typeof vuln?.url === 'string') {
      const m = vuln.url.match(GHSA_RE)
      if (m) ids.add(m[0].toUpperCase())
    }
  }
  return ids
}

/** GHSA IDs in `ids` that are not in the allowlist, sorted. Comparison is case-insensitive. */
export function findUnallowlisted(ids, allowlist = ALLOWLIST) {
  const allowed = new Set(Object.keys(allowlist).map((k) => k.toUpperCase()))
  return [...ids]
    .map((id) => id.toUpperCase())
    .filter((id) => !allowed.has(id))
    .sort()
}

/**
 * For each GHSA ID, the package names in `npm audit --json` whose `via`
 * chain references it (with the reported range and fix availability).
 * Used for the failure report so triage doesn't need a second lookup.
 */
export function packagesForAdvisories(audit, ids) {
  const wanted = new Set(ids.map((id) => id.toUpperCase()))
  const found = new Map()
  const vulns = audit?.vulnerabilities ?? audit?.advisories ?? {}
  for (const [name, vuln] of Object.entries(vulns)) {
    for (const via of vuln?.via ?? []) {
      if (typeof via !== 'object' || via === null || typeof via.url !== 'string') continue
      const m = via.url.match(GHSA_RE)
      const id = m ? m[0].toUpperCase() : null
      if (id && wanted.has(id)) {
        if (!found.has(id)) found.set(id, new Set())
        found
          .get(id)
          .add(
            `${name}${vuln?.range ? `@${vuln.range}` : ''}${via?.fixAvailable ? ` (fix: ${typeof via.fixAvailable === 'string' ? via.fixAvailable : 'available'})` : ''}`
          )
      }
    }
  }
  return new Map([...found].map(([id, pkgs]) => [id, [...pkgs]]))
}

export function runAuditJson(execFn = execFileSync) {
  try {
    return execFn('npm', ['audit', '--json'], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  } catch (err) {
    // npm audit exits non-zero when it reports findings; the JSON is still on stdout.
    const out = err.stdout?.toString() ?? ''
    if (!out.trim()) throw new Error(`npm audit produced no JSON output: ${err.message}`)
    return out
  }
}

/**
 * Run the gate. Returns { code, message }; the CLI wrapper exits with code.
 * `runAudit` is injectable so tests can drive this without network access.
 */
export function main(runAudit = runAuditJson) {
  let audit
  try {
    audit = JSON.parse(runAudit())
  } catch (err) {
    return {
      code: 2,
      message:
        `audit-gate: could not obtain npm audit JSON (${err.message}). ` +
        'The registry audit endpoint is unreachable from some networks; CI is the source of truth.',
    }
  }
  const ids = ghsaIdsFromAudit(audit)
  const bad = findUnallowlisted(ids)
  if (bad.length > 0) {
    const where = packagesForAdvisories(audit, bad)
    const lines = bad.map((id) => {
      const pkgs = where.get(id) ?? []
      const detail = pkgs.length > 0 ? ` — ${pkgs.join(', ')}` : ''
      return `  ${id}${detail}`
    })
    return {
      code: 1,
      message:
        `audit-gate: FAIL — ${bad.length} unallowlisted ${bad.length === 1 ? 'advisory' : 'advisories'}:\n` +
        lines.join('\n') +
        '\nTriage each one: upgrade to the fixed version, or document it in ALLOWLIST with a reason.',
    }
  }
  return {
    code: 0,
    message: `audit-gate: OK — ${ids.size} ${ids.size === 1 ? 'advisory' : 'advisories'} reported, all allowlisted.`,
  }
}

const invokedAsCli = process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href
/* v8 ignore next 3 — CLI entrypoint only; unit tests import this module instead. */
if (invokedAsCli) {
  const result = main()
  console.error(result.message)
  process.exit(result.code)
}
