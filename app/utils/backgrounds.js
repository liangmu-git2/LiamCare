// Built-in rest-screen backgrounds (AI generated wallpapers bundled with the app).
export const BUILTIN_BACKGROUNDS = [
  { id: 'misty-mountains', file: 'misty-mountains.jpg' },
  { id: 'bamboo-forest', file: 'bamboo-forest.jpg' },
  { id: 'river-dusk', file: 'river-dusk.jpg' },
  { id: 'starry-night', file: 'starry-night.jpg' },
  { id: 'green-forest', file: 'green-forest.jpg' },
  { id: 'warm-sand', file: 'warm-sand.jpg' }
]

export const BACKGROUND_CHOICES = [
  'theme', 'random', 'custom', 'none', ...BUILTIN_BACKGROUNDS.map(background => background.id)
]

// Resolves the `breakBackground` setting into either:
//   - null            use the active theme colour (cute theme artwork or classic colour)
//   - 'custom'        user supplied image
//   - a built-in id   one of BUILTIN_BACKGROUNDS
export function resolveBackgroundChoice (selected, random = Math.random) {
  if (selected === 'none' || selected === 'theme') return null
  if (selected === 'custom') return 'custom'
  if (!BACKGROUND_CHOICES.includes(selected) || selected === 'random') {
    const index = Math.floor(random() * BUILTIN_BACKGROUNDS.length)
    return BUILTIN_BACKGROUNDS[Math.min(index, BUILTIN_BACKGROUNDS.length - 1)].id
  }
  return selected
}

export function findBackground (id) {
  return BUILTIN_BACKGROUNDS.find(background => background.id === id) || null
}
