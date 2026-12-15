/** '/', '/es', '/projects/dark-forest' -> '/og/index.png', '/og/es.png', '/og/projects/dark-forest.png' */
export function ogImagePath(routePath: string): string {
  const clean = routePath.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '')
  return `/og/${clean === '' ? 'index' : clean}.png`
}

export function ogImageUrl(siteUrl: string, routePath: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${ogImagePath(routePath)}`
}
