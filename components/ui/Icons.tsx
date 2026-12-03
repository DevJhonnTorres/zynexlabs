import type { ComponentType } from 'react'
import { CloudIcon, CodeIcon, CpuIcon, LinkIcon, PaintbrushIcon } from '@primer/octicons-react'
import type { IconProps } from '@primer/octicons-react'

// GitHub Octicons for the five service lines.
const ICONS: Record<string, ComponentType<IconProps>> = {
  AI: CpuIcon,
  SW: CodeIcon,
  BC: LinkIcon,
  CD: CloudIcon,
  UX: PaintbrushIcon,
}

export function ServiceIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? ICONS.SW
  return <Icon className={className} aria-hidden="true" />
}
