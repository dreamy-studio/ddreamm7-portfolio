export type AccentId =
  | 'rosewater'
  | 'flamingo'
  | 'pink'
  | 'mauve'
  | 'red'
  | 'maroon'
  | 'peach'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'sky'
  | 'sapphire'
  | 'blue'
  | 'lavender'

export type FlavorId = 'mocha' | 'latte'

export type LocaleId = 'en' | 'es'

export interface SocialLink {
  id: 'github' | 'email' | 'whatsapp' | 'phone'
  label: string
  href: string
}

export type ProjectSlug = 'dark-forest' | 'neon-runner' | 'voxel-shooter' | 'pixel-art-tool' | 'terra-gen'

export interface Project {
  slug: ProjectSlug
  year: number
  stack: string[]                    // may be empty: an unknown stack is not a made-up one
  status: 'shipped' | 'wip' | 'concept'
  cover?: string            // 16:9, /projects/<slug>/cover.webp
  screenshots?: string[]    // 16:9, /projects/<slug>/shot-01.webp
  links?: { source?: string; download?: string }
}

export type SkillCategory = 'engines' | 'languages' | 'frontend' | 'design' | 'tools'

export type ExperienceSlug = 'indie' | 'studio' | 'education'

export interface ExperienceItem {
  slug: ExperienceSlug
  period: string
}

export interface NavSection {
  id: 'hero' | 'about' | 'skills' | 'projects' | 'experience' | 'contact'
  key: 'hero' | 'about' | 'skills' | 'projects' | 'experience' | 'contact'
}
