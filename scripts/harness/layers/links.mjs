import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT, APPS, appDir } from '../lib.mjs';

// A line is a routing candidate when it contains an href/router target.
const TRIGGER = /(?:\bhref\b|\bto\s*[:=]|\brouter\.(?:push|replace)\s*\(|\b(?:redirect|permanentRedirect)\s*\(|\bnew URL\s*\()/;
// Any quoted string literal that starts with "/" on that line.
const LITERAL = /(['"`])(\/[^'"`\n]*)\1/g;

const IGNORED_DIRS = new Set(['node_modules', '.next', 'dist', 'stories', '.storybook', 'coverage']);

function walkSource(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (!IGNORED_DIRS.has(entry)) walkSource(full, out);
    } else if (/\.(tsx?|jsx?)$/.test(entry) && !/\.stories\./.test(entry) && !entry.startsWith('Test')) {
      out.push(full);
    }
  }
  return out;
}

/** Return built routes, or null when the manifest is missing or has no usable routes. */
export function getRouteManifest(app) {
  const file = path.join(appDir(app), '.next', 'app-path-routes-manifest.json');
  if (!existsSync(file)) return null;
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const values = Object.values(raw);
  if (values.some((route) => typeof route !== 'string' || !route.startsWith('/'))) return null;
  const routes = [...new Set(values)].filter((r) => r !== '/_not-found' && r !== '/_error');
  return routes.length ? routes.sort() : null;
}

function routeSegments(route) {
  return route.split('/').filter(Boolean);
}

function segmentMatches(routeSeg, targetSeg) {
  return routeSeg.startsWith('[') || routeSeg === targetSeg;
}

function matchesRoute(route, target) {
  const rs = routeSegments(route);
  const ts = routeSegments(target);
  if (rs.length !== ts.length) return false;
  return rs.every((seg, i) => segmentMatches(seg, ts[i]));
}

/** True when some route equals `prefix` or lives below it. */
function matchesPrefix(route, prefix) {
  const rs = routeSegments(route);
  const ps = routeSegments(prefix);
  if (ps.length > rs.length) return false;
  return ps.every((seg, i) => segmentMatches(rs[i], seg));
}

function cleanTarget(raw) {
  const noQuery = raw.split('?')[0].split('#')[0];
  if (noQuery === '') return '';
  return noQuery.length > 1 ? noQuery.replace(/\/+$/, '') : noQuery;
}

function extractLinks(app) {
  const links = [];
  const files = walkSource(path.join(appDir(app), 'src'));
  const middleware = path.join(appDir(app), 'middleware.ts');
  if (existsSync(middleware)) files.push(middleware);

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      if (!TRIGGER.test(line)) return;
      LITERAL.lastIndex = 0;
      let m;
      while ((m = LITERAL.exec(line))) {
        const quote = m[1];
        const raw = m[2];
        if (!raw || raw.startsWith('//')) continue;
        const isTemplate = quote === '`' && raw.includes('${');
        const prefixRaw = isTemplate ? raw.split('${')[0] : raw;
        if (prefixRaw.startsWith('/api/') || prefixRaw === '/api') continue;
        const target = cleanTarget(prefixRaw);
        if (!target) continue;
        links.push({ target, isTemplate, file: rel, line: idx + 1 });
      }
    });
  }
  return links;
}

function extractMatchers(app) {
  const file = path.join(appDir(app), 'middleware.ts');
  const src = readFileSync(file, 'utf8');
  const block = src.match(/matcher\s*:\s*\[([\s\S]*?)\]/);
  if (!block) return [];
  const lines = src.split('\n');
  const matchers = [];
  for (const m of block[1].matchAll(/['"`]([^'"`]+)['"`]/g)) {
    const pattern = m[1];
    const lineNo = lines.findIndex((l) => l.includes(pattern)) + 1;
    matchers.push({ pattern, file: path.relative(ROOT, file), line: lineNo || 1 });
  }
  return matchers;
}

function matcherBase(pattern) {
  // "/pos/:path*" -> "/pos"; "/login" -> "/login"
  const dynamic = pattern.indexOf('/:');
  const base = dynamic === -1 ? pattern : pattern.slice(0, dynamic);
  return base === '' ? '/' : base;
}

/** Static analysis of internal links and middleware matchers against built routes. */
export function analyzeApp(app) {
  const routes = getRouteManifest(app);
  if (!routes) return { app, routes: null, links: [], broken: [], matcherBroken: [], matchers: [] };

  const links = extractLinks(app);
  const grouped = new Map();
  for (const link of links) {
    const valid = link.isTemplate
      ? routes.some((r) => matchesPrefix(r, link.target))
      : routes.some((r) => matchesRoute(r, link.target));
    if (valid) continue;

    const key = link.target;
    if (!grouped.has(key)) grouped.set(key, { target: key, isTemplate: link.isTemplate, sources: [] });
    grouped.get(key).sources.push(`${link.file}:${link.line}`);
  }

  const matchers = extractMatchers(app);
  const matcherBroken = [];
  for (const matcher of matchers) {
    const base = matcherBase(matcher.pattern);
    const valid = base === '/' || routes.some((r) => matchesPrefix(r, base));
    if (!valid) matcherBroken.push({ ...matcher, base });
  }

  return { app, routes, links, broken: [...grouped.values()], matcherBroken, matchers };
}

/** Run the links layer and return analysis for later layers (web). */
export function runLinks(reporter) {
  const analysis = {};
  for (const app of APPS) {
    const result = analyzeApp(app);
    analysis[app] = result;

    if (!result.routes) {
      reporter.fail(`${app}: internal links`, 'Missing or invalid .next/app-path-routes-manifest.json. Run the build layer first.');
      continue;
    }

    if (result.links.length === 0) {
      reporter.fail(`${app}: internal links`, 'No internal links found in app sources');
    } else if (result.broken.length === 0) {
      reporter.pass(
        `${app}: internal links resolve`,
        `${result.links.length} links checked against ${result.routes.length} built routes`
      );
    } else {
      for (const bad of result.broken) {
        const sources = bad.sources.slice(0, 4).join(', ');
        const more = bad.sources.length > 4 ? ` (+${bad.sources.length - 4} more)` : '';
        reporter.fail(
          `${app}: broken route target ${bad.target}${bad.isTemplate ? '${…}' : ''}`,
          `no matching route; linked from ${sources}${more}`
        );
      }
    }

    if (result.matchers.length === 0) {
      reporter.fail(`${app}: middleware matchers`, 'No matchers found in middleware.ts');
    } else if (result.matcherBroken.length === 0) {
      reporter.pass(`${app}: middleware matchers match built routes`, `${result.matchers.length} matchers`);
    } else {
      for (const bad of result.matcherBroken) {
        reporter.fail(
          `${app}: middleware matcher ${bad.pattern} matches no route`,
          `${bad.file}:${bad.line} (base ${bad.base})`
        );
      }
    }
  }
  return analysis;
}
