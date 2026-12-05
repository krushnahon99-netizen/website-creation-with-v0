export const PLANS = [
  {
    value: 'hobby',
    label: 'Hobby',
    badge: 'Free',
    description: 'For personal projects, prototypes, and learning.',
  },
  {
    value: 'pro',
    label: 'Pro',
    badge: '$20/mo',
    description: 'For professional developers and teams shipping to production.',
  },
] as const

export const ROLES = [
  { value: 'developer', label: 'Developer' },
  { value: 'designer', label: 'Designer' },
  { value: 'product', label: 'Product manager' },
  { value: 'founder', label: 'Founder' },
  { value: 'student', label: 'Student' },
  { value: 'other', label: 'Something else' },
] as const

export const GOALS = [
  { value: 'website', label: 'A website or landing page' },
  { value: 'app', label: 'A full-stack web app' },
  { value: 'prototype', label: 'A prototype to share' },
  { value: 'components', label: 'UI components' },
  { value: 'exploring', label: 'Just exploring' },
] as const

export const EXPERIENCE_LEVELS = [
  { value: 'new', label: 'Brand new to AI tools' },
  { value: 'occasional', label: 'Tried a few times' },
  { value: 'daily', label: 'Use AI tools daily' },
] as const
