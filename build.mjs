// Génère fr/ et en/ à partir de content.mjs. Lancer : node build.mjs
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { posix } from 'node:path'
import { ui, projects, EMAIL, SEGMENT, standalone } from './content.mjs'

const LANGS = ['fr', 'en']
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const hasPage = (p) => p.page !== false
const pages = projects.filter(hasPage)
const bySlug = (slug) => projects.find((p) => p.slug === slug)

const homePath = (lang) => `${lang}/index.html`
const casePath = (lang, slug) => `${lang}/${SEGMENT[lang]}/${slug}/index.html`
const rel = (from, to) => posix.relative(posix.dirname(from), to) || posix.basename(to)

const mailto = (lang) => {
  const m = ui[lang].mail
  return `mailto:${EMAIL}?subject=${encodeURIComponent(m.subject)}&amp;body=${encodeURIComponent(m.body)}`
}

const FONTS =
  'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500&family=Sora:wght@600;700&display=swap'

function picture(cur, image, alt, { sizes, eager = false, cls = '' }) {
  const n = image.name
  const a = (p) => rel(cur, `assets/img/${p}`)
  const loading = eager ? 'fetchpriority="high"' : 'loading="lazy"'
  return `<picture>
    <source type="image/webp" srcset="${a(`${n}-800.webp`)} 800w, ${a(`${n}-1600.webp`)} 1600w" sizes="${sizes}">
    <img class="${cls}" src="${a(`${n}-1600.jpg`)}" srcset="${a(`${n}-800.jpg`)} 800w, ${a(`${n}-1600.jpg`)} 1600w" sizes="${sizes}" alt="${esc(alt)}" width="${image.w}" height="${image.h}" ${loading} decoding="async">
  </picture>`
}

function shell({ lang, cur, alt, title, description, main }) {
  const t = ui[lang]
  const other = lang === 'fr' ? 'en' : 'fr'
  const home = rel(cur, homePath(lang))
  const anchor = (id) => `${home}#${id}`
  const asset = (p) => rel(cur, `assets/${p}`)
  const langLink = (l) =>
    `<a href="${rel(cur, alt[l])}" lang="${l}" hreflang="${l}" data-lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`
  const ids = ['services', 'work', 'method', 'about']
  const navItems = ids.map((id) => `<li><a href="${anchor(id)}">${esc(t.nav[id])}</a></li>`).join('')

  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#141417">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Solutions Quantilope Inc.">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:locale" content="${t.locale}">
  <meta property="og:locale:alternate" content="${ui[other].locale}">
  <link rel="icon" type="image/png" href="${rel(cur, 'assets/img/favicon.png')}">
  <link rel="apple-touch-icon" href="${rel(cur, 'assets/img/apple-touch-icon.png')}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}">
  <link rel="stylesheet" href="${asset('site.css')}">
  <script>document.documentElement.classList.add('js')</script>
</head>
<body>
  <a class="skip" href="#main">${esc(t.skip)}</a>
  <header class="head">
    <div class="wrap head__inner">
      <a class="brand" href="${home}">
        <img class="brand__logo" src="${rel(cur, 'assets/img/logo-horizontal.png')}" alt="Solutions Quantilope Inc." width="772" height="241">
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav">${esc(t.menu)}</button>
      <nav class="nav" id="nav" aria-label="${lang === 'fr' ? 'Navigation principale' : 'Main navigation'}">
        <ul>${navItems}</ul>
        <div class="lang" role="group" aria-label="${esc(t.langLabel)}">${langLink('fr')}${langLink('en')}</div>
        <a class="btn btn--sm" href="${mailto(lang)}">${esc(t.cta)}</a>
      </nav>
    </div>
  </header>
  <main id="main">
${main}
  </main>
  <footer class="foot">
    <div class="wrap foot__grid">
      <div class="foot__brand">
        <img src="${rel(cur, 'assets/img/logo-principal.png')}" alt="Solutions Quantilope Inc." width="712" height="550">
        <p>${esc(t.footer.tagline)}</p>
      </div>
      <nav aria-label="${lang === 'fr' ? 'Pied de page' : 'Footer'}">
        <ul class="foot__nav">${navItems}</ul>
      </nav>
      <div class="foot__contact">
        <a class="btn btn--sm" href="${mailto(lang)}">${esc(t.cta)}</a>
        <p><a href="mailto:${EMAIL}">${EMAIL}</a></p>
      </div>
    </div>
    <div class="wrap foot__legal"><p>${esc(t.footer.copy)}</p></div>
  </footer>
  <script src="${asset('site.js')}" defer></script>
</body>
</html>
`
}

const altPaths = (kind, slug) =>
  Object.fromEntries(LANGS.map((l) => [l, kind === 'home' ? homePath(l) : casePath(l, slug)]))

function homeMain(lang) {
  const cur = homePath(lang)
  const t = ui[lang]
  const h = t.home
  const panther = bySlug('panther')

  const heroH1 = `${esc(h.hero.h1[0])}<em>${esc(h.hero.h1[1])}</em>${esc(h.hero.h1[2])}`

  const why = h.why.items
    .map((i) => `<li><h3>${esc(i.t)}</h3><p>${esc(i.d)}</p></li>`)
    .join('\n          ')

  const services = h.services.items
    .map((s) => {
      const ex = s.ex ? bySlug(s.ex) : null
      const exHtml = ex
        ? `<a class="svc__ex" href="${rel(cur, casePath(lang, ex.slug))}"><span class="kicker">${esc(h.services.example)}</span> ${esc(ex[lang].title)} <span aria-hidden="true">→</span></a>`
        : '<span></span>'
      return `
          <li class="svc">
            <h3>${esc(s.t)}</h3>
            <p>${esc(s.d)}</p>
            ${exHtml}
          </li>`
    })
    .join('')

  const featured = projects
    .filter((p) => p.featured)
    .map((p) => {
      const c = p[lang]
      return `
          <li>
            <a class="feat" href="${rel(cur, casePath(lang, p.slug))}">
              <div class="feat__img">${picture(cur, p.image, c.imageAlt, { sizes: '(min-width: 960px) 580px, 100vw' })}</div>
              <div class="feat__meta">
                <span class="chip chip--${p.status}">${esc(t.status[p.status])}</span>
                <span class="feat__owner">${esc(c.owner)}</span>
              </div>
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.summary)}</p>
              <span class="feat__open">${esc(h.work.open)} <span aria-hidden="true">→</span></span>
            </a>
          </li>`
    })
    .join('')

  const rows = projects
    .filter((p) => !p.featured)
    .map((p) => {
      const c = p[lang]
      const inner = `
              <div class="row__main"><h3>${esc(c.title)}</h3><p>${esc(c.tagline)}</p></div>
              <p class="row__owner">${esc(c.owner)}</p>
              <p class="row__status"><span class="chip chip--${p.status}">${esc(t.status[p.status])}</span></p>`
      return hasPage(p)
        ? `
          <li><a class="row" href="${rel(cur, casePath(lang, p.slug))}">${inner}
            <span class="row__arrow" aria-label="${esc(h.work.open)}">→</span></a></li>`
        : `
          <li><div class="row row--static">${inner}
            <span class="row__arrow" aria-hidden="true"></span></div></li>`
    })
    .join('')

  const steps = h.method.steps
    .map(
      (s, i) => `
          <li>
            <span class="steps__n" aria-hidden="true">0${i + 1}</span>
            <h3>${esc(s.t)}</h3>
            <p>${esc(s.d)}</p>
          </li>`
    )
    .join('')

  const head = (id, eyebrow, h2, sub) => `
        <header class="sec-head">
          <p class="kicker">${esc(eyebrow)}</p>
          <h2>${h2}</h2>${sub ? `\n          <p class="sub">${esc(sub)}</p>` : ''}
        </header>`

  const main = `
    <section class="hero">
      <div class="hero__media">
        ${picture(cur, panther.image, panther[lang].imageAlt, { sizes: '(min-width: 960px) 50vw, 100vw', eager: true, cls: 'hero__img' })}
        <a class="hero__cap" href="${rel(cur, casePath(lang, 'panther'))}">
          <span class="kicker">${esc(h.hero.captionTag)}</span>
          <strong>${esc(h.hero.captionTitle)}</strong>
          <span>${esc(h.hero.captionOwner)} <span aria-hidden="true">→</span></span>
        </a>
      </div>
      <div class="hero__copy">
        <p class="kicker kicker--hero">${esc(h.hero.kicker)}</p>
        <h1>${heroH1}</h1>
        <p class="lede">${esc(h.hero.lede)}</p>
        <div class="hero__cta">
          <a class="btn" href="${mailto(lang)}">${esc(t.cta)} <span aria-hidden="true">→</span></a>
          <a class="btn btn--ghost" href="#work">${esc(h.hero.cta2)}</a>
        </div>
        <ul class="hero__sectors">${h.hero.sectors.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="proof" aria-label="${esc(h.proof.label)}">
      <div class="wrap proof__inner">
        <p class="kicker">${esc(h.proof.label)}</p>
        <ul>${h.proof.names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="sec sec--soft" id="why">
      <div class="wrap">${head('why', h.why.eyebrow, esc(h.why.h2))}
        <ul class="why">
          ${why}
        </ul>
      </div>
    </section>

    <section class="sec" id="services">
      <div class="wrap">${head('services', h.services.eyebrow, esc(h.services.h2), h.services.sub)}
        <ul class="svcs">${services}
        </ul>
      </div>
    </section>

    <section class="sec sec--soft" id="work">
      <div class="wrap">${head('work', h.work.eyebrow, esc(h.work.h2), h.work.sub)}
        <ul class="featured">${featured}
        </ul>
        <h3 class="more kicker">${esc(h.work.more)}</h3>
        <div class="ledger__head kicker" aria-hidden="true">
          <span>${esc(h.work.cols.project)}</span><span>${esc(h.work.cols.client)}</span><span>${esc(h.work.cols.status)}</span>
        </div>
        <ul class="ledger">${rows}
        </ul>
      </div>
    </section>

    <section class="sec sec--night" id="method">
      <div class="wrap">${head('method', h.method.eyebrow, esc(h.method.h2), h.method.sub)}
        <ol class="steps">${steps}
        </ol>
      </div>
    </section>

    <section class="sec sec--soft" id="about">
      <div class="wrap about">
        <div>
          <p class="kicker">${esc(h.about.eyebrow)}</p>
          <h2>${esc(h.about.h2)}</h2>
        </div>
        <div class="about__text">
          ${h.about.p.map((p) => `<p>${esc(p)}</p>`).join('\n          ')}
        </div>
        <dl class="about__specs">
          ${h.about.specs.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </section>

    <section class="final" id="contact">
      <div class="wrap final__inner">
        <h2>${esc(h.final.h2)}</h2>
        <p>${esc(h.final.body)}</p>
        <div class="final__cta">
          <a class="btn btn--lg" href="${mailto(lang)}">${esc(t.cta)} <span aria-hidden="true">→</span></a>
          <p>${esc(h.final.or)} <a href="mailto:${EMAIL}">${EMAIL}</a></p>
        </div>
      </div>
    </section>`

  return shell({ lang, cur, alt: altPaths('home'), title: h.title, description: h.description, main })
}

function caseMain(lang, p) {
  const cur = casePath(lang, p.slug)
  const t = ui[lang]
  const c = p[lang]
  const home = rel(cur, homePath(lang))
  const index = pages.indexOf(p)
  const prev = pages[(index + pages.length - 1) % pages.length]
  const next = pages[(index + 1) % pages.length]

  const media = p.image
    ? `<figure class="wrap case-media">${picture(cur, p.image, c.imageAlt, {
        sizes: '(min-width: 1240px) 1240px, 100vw',
        eager: true,
      })}</figure>`
    : ''

  const sections = c.sections
    .map(
      (s) => `
        <section class="case-sec">
          <h2 class="kicker">${esc(s.k)}</h2>
          <p>${esc(s.t)}</p>
        </section>`
    )
    .join('')

  const stack = c.stack.length
    ? `
        <section class="case-sec">
          <h2 class="kicker">${esc(t.case.tech)}</h2>
          <ul class="stack">${c.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </section>`
    : ''

  const visit = p.link
    ? `
        <section class="case-sec">
          <h2 class="kicker">Web</h2>
          <p><a class="btn btn--dark" href="${p.link}" target="_blank" rel="noopener noreferrer">${esc(t.case.visit)} <span aria-hidden="true">↗</span></a></p>
        </section>`
    : ''

  const main = `
    <section class="case-head">
      <div class="wrap">
        <p class="crumb"><a href="${home}#work">${esc(t.case.crumb)}</a><span aria-hidden="true"> / </span><span>${esc(c.title)}</span></p>
        <p class="case-head__status"><span class="chip chip--${p.status}">${esc(t.status[p.status])}</span></p>
        <h1>${esc(c.title)}</h1>
        <p class="lede">${esc(c.tagline)}</p>
        <dl class="case-meta">
          ${c.specs.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </section>
    ${media}
    <div class="wrap case-body">${sections}${stack}${visit}
    </div>
    <section class="final final--case">
      <div class="wrap final__inner">
        <h2>${esc(t.case.ctaH)}</h2>
        <p>${esc(t.case.ctaP)}</p>
        <div class="final__cta">
          <a class="btn btn--lg" href="${mailto(lang)}">${esc(t.cta)} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
    <nav class="wrap case-nav" aria-label="${lang === 'fr' ? 'Autres projets' : 'Other projects'}">
      <a href="${rel(cur, casePath(lang, prev.slug))}" rel="prev">
        <span class="kicker">← ${esc(t.case.prev)}</span>
        <strong>${esc(prev[lang].title)}</strong>
      </a>
      <a href="${rel(cur, casePath(lang, next.slug))}" rel="next">
        <span class="kicker">${esc(t.case.next)} →</span>
        <strong>${esc(next[lang].title)}</strong>
      </a>
    </nav>`

  return shell({
    lang,
    cur,
    alt: altPaths('case', p.slug),
    title: `${c.title} | Solutions Quantilope`,
    description: c.tagline,
    main,
  })
}

const STATUS_CSS = `
:root{--night:#141417;--orange:#ff5500;--crimson:#ff0066;--magenta:#c800b4;--violet:#8a00e6;--brand:linear-gradient(135deg,var(--orange),var(--crimson) 34%,var(--magenta) 68%,var(--violet))}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
html{background:var(--night);color-scheme:dark}
body{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;color:#fff;font-family:'Figtree','Segoe UI',system-ui,-apple-system,sans-serif;font-size:1.0625rem;line-height:1.6;-webkit-font-smoothing:antialiased;background:radial-gradient(52rem 28rem at 92% -8%,rgba(138,0,230,.38),transparent 62%),radial-gradient(44rem 24rem at -6% 108%,rgba(255,85,0,.26),transparent 62%),var(--night)}
a{color:inherit;text-decoration:none}
:focus-visible{outline:3px solid #fff;outline-offset:3px}
.top{height:4px;background:var(--brand)}
.bar{width:min(100% - 2.5rem,1120px);margin:0 auto;padding-top:1.25rem;display:flex;justify-content:flex-end}
.lang{display:none;gap:.15rem}
.js .lang{display:inline-flex}
.lang button{font:700 .85rem 'Figtree','Segoe UI',system-ui,sans-serif;background:transparent;color:rgba(255,255,255,.72);border:0;border-radius:4px;padding:.3rem .6rem;cursor:pointer}
.lang button[aria-pressed=true]{background:#fff;color:var(--night)}
.stage{flex:1;width:min(100% - 2.5rem,1120px);margin:0 auto;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(2rem,6vw,5rem);align-items:center;padding-block:clamp(2rem,6vw,4rem)}
html:not(.js) .copy>[data-pane]+[data-pane]{margin-top:3rem;padding-top:3rem;border-top:1px solid rgba(255,255,255,.16)}
.kicker{font-weight:700;font-size:.75rem;letter-spacing:.14em;text-transform:uppercase;color:var(--orange)}
.rule{display:block;width:3.5rem;height:4px;border-radius:2px;background:var(--brand);margin-bottom:1.5rem}
.big{font-family:'Sora','Segoe UI',system-ui,sans-serif;font-weight:700;font-size:clamp(4.5rem,13vw,9rem);line-height:.95;letter-spacing:-.05em;background:var(--brand);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:1rem}
h1{font-family:'Sora','Segoe UI',system-ui,sans-serif;font-weight:700;letter-spacing:-.03em;line-height:1.06;font-size:clamp(2.2rem,5vw,3.9rem);margin-top:1rem;text-wrap:balance}
.lede{margin-top:1.25rem;max-width:46ch;color:rgba(255,255,255,.8);font-size:1.12rem}
.progress{margin-top:1.75rem;height:4px;max-width:20rem;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}
.progress span{display:block;height:100%;width:38%;border-radius:2px;background:var(--brand);animation:slide 1.8s ease-in-out infinite}
@keyframes slide{from{transform:translateX(-100%)}to{transform:translateX(265%)}}
.actions{margin-top:2rem;display:flex;flex-wrap:wrap;align-items:center;gap:1rem 1.75rem}
.btn{display:inline-flex;padding:.95rem 1.5rem;border-radius:6px;background:var(--orange);color:var(--night);font-weight:700;transition:background .2s}
.btn:hover{background:#ff7a3d}
.link{font-weight:600;border-bottom:2px solid var(--orange);padding-bottom:2px}
.mark{display:flex;justify-content:center}
.mark img{width:min(100%,26rem);height:auto;filter:drop-shadow(0 0 70px rgba(138,0,230,.35))}
.legal{width:min(100% - 2.5rem,1120px);margin:0 auto;padding-block:1.25rem 1.75rem;border-top:1px solid rgba(255,255,255,.16);font-size:.85rem;color:rgba(255,255,255,.6)}
@media(max-width:820px){.stage{grid-template-columns:1fr}.mark{order:-1}.mark img{width:min(68%,15rem)}}
@media(prefers-reduced-motion:reduce){.progress span{animation:none}}
`.trim()

// Page autonome (CSS intégré, FR/EN). `abs` : chemins depuis la racine, pour la 404 servie à n'importe quelle adresse.
function statusPage(kind, { abs = false } = {}) {
  const c = standalone[kind]
  const p = (path) => (abs ? '/' : '') + path
  const titles = Object.fromEntries(LANGS.map((l) => [l, `${c[l].title} | Solutions Quantilope Inc.`]))

  const pane = (lang) => {
    const k = standalone.common[lang]
    const t = c[lang]
    const actions =
      kind === 'notfound'
        ? `<a class="btn" href="/${lang}/">${esc(k.home)}</a><a class="link" href="/${lang}/#work">${esc(k.portfolio)}</a>`
        : `<a class="btn" href="${mailto(lang)}">${esc(k.write)}</a>${kind === 'soon' ? `<a class="link" href="mailto:${EMAIL}">${EMAIL}</a>` : ''}`
    return `
        <div data-pane="${lang}" lang="${lang}">
          ${kind === 'soon' ? '<span class="rule" aria-hidden="true"></span>' : ''}${kind === 'notfound' ? '<p class="big" aria-hidden="true">404</p>' : ''}
          <p class="kicker">${esc(t.kicker)}</p>
          <h1>${esc(t.h1)}</h1>
          <p class="lede">${esc(t.p)}</p>
          ${kind === 'maintenance' ? '<div class="progress" aria-hidden="true"><span></span></div>' : ''}
          <div class="actions">${actions}</div>
        </div>`
  }

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titles.fr)}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#141417">
  <link rel="icon" type="image/png" href="${p('assets/img/favicon.png')}">
  <link rel="apple-touch-icon" href="${p('assets/img/apple-touch-icon.png')}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}">
  <style>${STATUS_CSS}</style>
  <script>document.documentElement.classList.add('js')</script>
</head>
<body>
  <div class="top" aria-hidden="true"></div>
  <header class="bar">
    <div class="lang" role="group" aria-label="Langue / Language">
      <button type="button" data-set="fr" lang="fr">FR</button>
      <button type="button" data-set="en" lang="en">EN</button>
    </div>
  </header>
  <main class="stage">
    <div class="copy">${LANGS.map(pane).join('')}
    </div>
    <div class="mark">
      <img src="${p('assets/img/logo-principal.png')}" alt="Solutions Quantilope Inc." width="712" height="550">
    </div>
  </main>
  <footer class="legal">
    ${LANGS.map((l) => `<p data-pane="${l}" lang="${l}">${esc(standalone.common[l].legal)}</p>`).join('\n    ')}
  </footer>
  <script>
    (function () {
      var titles = ${JSON.stringify(titles)}
      var d = document.documentElement
      var lang = null
      try { lang = localStorage.getItem('sq_lang') } catch (e) {}
      var m = location.pathname.match(/^\\/(fr|en)(\\/|$)/)
      if (m) lang = m[1]
      if (lang !== 'fr' && lang !== 'en') lang = /^en/i.test(navigator.language || '') ? 'en' : 'fr'
      function show(l) {
        d.lang = l
        document.title = titles[l]
        document.querySelectorAll('[data-pane]').forEach(function (el) { el.hidden = el.getAttribute('data-pane') !== l })
        document.querySelectorAll('[data-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === l)) })
      }
      document.querySelectorAll('[data-set]').forEach(function (b) {
        b.addEventListener('click', function () {
          var l = b.getAttribute('data-set')
          try { localStorage.setItem('sq_lang', l) } catch (e) {}
          show(l)
        })
      })
      show(lang)
    })()
  </script>
</body>
</html>
`
}

const rootIndex = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Solutions Quantilope</title>
  <meta name="color-scheme" content="dark">
  <link rel="icon" type="image/png" href="assets/img/favicon.png">
  <noscript><meta http-equiv="refresh" content="0;url=fr/index.html"></noscript>
  <script>
    (function () {
      var lang = null
      try { lang = localStorage.getItem('sq_lang') } catch (e) {}
      if (lang !== 'fr' && lang !== 'en') lang = /^en/i.test(navigator.language || '') ? 'en' : 'fr'
      location.replace(lang + '/index.html')
    })()
  </script>
</head>
<body style="font-family:system-ui,sans-serif;background:#141417;color:#fff;padding:2rem">
  <p><a href="fr/index.html">Français</a> · <a href="en/index.html">English</a></p>
</body>
</html>
`

for (const l of LANGS) rmSync(l, { recursive: true, force: true })

const write = (path, html) => {
  mkdirSync(posix.dirname(path), { recursive: true })
  writeFileSync(path, html)
}

write('index.html', rootIndex)
write('coming-soon.html', statusPage('soon'))
write('maintenance.html', statusPage('maintenance'))
write('404.html', statusPage('notfound', { abs: true }))
let count = 4
for (const lang of LANGS) {
  write(homePath(lang), homeMain(lang))
  count++
  for (const p of pages) {
    write(casePath(lang, p.slug), caseMain(lang, p))
    count++
  }
}
console.log(`${count} pages générées.`)
