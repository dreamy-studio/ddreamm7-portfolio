import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useI18n } from 'vue-i18n'
import { localeFromPath, localizedPath } from '@/i18n/locale-path'
import { resolveSiteUrl } from './site'
import { getProject } from '@/data/projects'
import { profile } from '@/data/profile'

const SITE_URL = resolveSiteUrl(import.meta.env.VITE_SITE_URL)

const SEO_KEYS: Record<string, string> = {
  home: 'home',
  skills: 'skills',
  projects: 'projects',
  experience: 'experience',
  contact: 'contact',
  'not-found': 'notFound',
}

export function usePageSeo(): void {
  const route = useRoute()
  const { t, locale } = useI18n()

  const page = computed(() => {
    const name = typeof route.name === 'string' ? route.name : ''
    if (name === 'project') {
      const project = getProject(String(route.params.slug ?? ''))
      if (project) {
        return {
          title: `${t(`projects.items.${project.slug}.title`)} — ${t('site.name')}`,
          description: t(`projects.items.${project.slug}.description`),
        }
      }
      return { title: t('seo.notFound.title'), description: t('seo.notFound.description') }
    }
    const key = SEO_KEYS[name] ?? 'home'
    return { title: t(`seo.${key}.title`), description: t(`seo.${key}.description`) }
  })

  const canonical = computed(() => `${SITE_URL}${route.path === '/' ? '' : route.path}`)

  useHead(() => {
    const current = localeFromPath(route.path)
    const en = localizedPath(route.path, 'en')
    const es = localizedPath(route.path, 'es')
    const alternate = (path: string, hreflang: string) => ({
      rel: 'alternate' as const,
      href: `${SITE_URL}${path === '/' ? '' : path}`,
      hreflang,
    })

    const personJsonLd =
      route.name === 'home'
        ? JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: profile.name,
            url: SITE_URL,
            jobTitle: t('hero.tagline'),
            sameAs: profile.socials
              .map((s) => s.href)
              .filter((href) => /^https?:\/\//.test(href)),
          })
        : null

    return {
      htmlAttrs: { lang: current },
      title: page.value.title,
      link: [
        { rel: 'canonical', href: canonical.value },
        alternate(en, 'en'),
        alternate(es, 'es'),
        alternate(en, 'x-default'),
      ],
      meta: [
        { name: 'description', content: page.value.description },
        { property: 'og:type', content: route.name === 'project' ? 'article' : 'website' },
        { property: 'og:site_name', content: t('site.name') },
        { property: 'og:title', content: page.value.title },
        { property: 'og:description', content: page.value.description },
        { property: 'og:url', content: canonical.value },
        { property: 'og:locale', content: current === 'es' ? 'es_ES' : 'en_US' },
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:title', content: page.value.title },
        { name: 'twitter:description', content: page.value.description },
        ...(route.name === 'not-found' ? [{ name: 'robots', content: 'noindex' }] : []),
      ],
      script: personJsonLd
        ? [{ type: 'application/ld+json', innerHTML: personJsonLd }]
        : [],
    }
  })

  // `locale` is referenced so the head re-evaluates on language change.
  void locale.value
}
