import type { Project } from '@/types'

export const projects: Project[] = [
  {
    slug: 'dark-forest',
    year: 2026,
    stack: [], // engine not chosen yet — an empty array is the honest value (D5a)
    status: 'wip',
    // no links: the repository is private and empty (D11)
    // no cover / screenshots yet: ProjectArt renders labelled frames (D4)
  },
  {
    slug: 'neon-runner',
    year: 2025,
    stack: ['Unreal Engine 5', 'Blueprints', 'C++'],
    cover: '/project-placeholder.svg',
    links: {
      source: 'https://github.com/ddreamm7',
      download: 'https://github.com/ddreamm7/neon-runner/releases/latest',
    },
  },
  {
    slug: 'voxel-shooter',
    year: 2024,
    stack: ['Unity', 'C#', 'Compute Shaders'],
    cover: '/project-placeholder.svg',
    links: {
      source: 'https://github.com/ddreamm7',
      download: 'https://github.com/ddreamm7/voxel-shooter/releases/latest',
    },
  },
  {
    slug: 'pixel-art-tool',
    year: 2024,
    stack: ['Vue 3', 'TypeScript', 'Canvas API'],
    cover: '/project-placeholder.svg',
    links: {
      source: 'https://github.com/ddreamm7',
      download: 'https://github.com/ddreamm7/pixel-art-tool/releases/latest',
    },
  },
  {
    slug: 'terra-gen',
    year: 2023,
    stack: ['Godot', 'GDScript', 'FastNoise'],
    cover: '/project-placeholder.svg',
    links: {
      source: 'https://github.com/ddreamm7',
      download: 'https://github.com/ddreamm7/terra-gen/releases/latest',
    },
  },
]

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}
