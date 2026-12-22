// Cute themes for LiamCare: shared metadata, mascot artwork and decorations.
// The artwork is inlined as SVG so the app stays fully offline-capable.

export const DEFAULT_CUTE_THEME = 'mochi'

export const CUTE_THEMES = [
  {
    id: 'mochi',
    swatch: '#FFD7E1',
    palette: ['#FFF5EB', '#F4839A', '#EDBA64', '#5E4640'],
    previewBg: '#FFF5EB',
    previewAccent: '#F4839A',
    previewSoft: '#FFDDE5',
    previewInk: '#5E4640',
    previewLine: '#EBCFC1',
    decorative: 'heart'
  },
  {
    id: 'mint',
    swatch: '#BFE8D2',
    palette: ['#F1FAF4', '#3F9B78', '#F0C95F', '#2F5446'],
    previewBg: '#F1FAF4',
    previewAccent: '#3F9B78',
    previewSoft: '#D5F0DF',
    previewInk: '#2F5446',
    previewLine: '#CFE6D8',
    decorative: 'leaf'
  },
  {
    id: 'bunny',
    swatch: '#C9B8FF',
    palette: ['#27284C', '#FFE08A', '#B9A8FF', '#FFF8EC'],
    previewBg: '#27284C',
    previewAccent: '#FFE08A',
    previewSoft: '#494985',
    previewInk: '#FFF8EA',
    previewLine: '#4C4A7E',
    decorative: 'star'
  },
  {
    id: 'cat',
    swatch: '#FFD1B5',
    palette: ['#FFF1E8', '#F17863', '#F2C45A', '#82CDAE'],
    previewBg: '#FFF1E8',
    previewAccent: '#F17863',
    previewSoft: '#FFD9C6',
    previewInk: '#5E3E37',
    previewLine: '#F0D0C0',
    decorative: 'paw'
  }
]

export const CUTE_THEME_IDS = CUTE_THEMES.map(theme => theme.id)

export function isCuteThemeId (value) {
  return CUTE_THEME_IDS.includes(value)
}

export function getCuteTheme (id) {
  return CUTE_THEMES.find(theme => theme.id === id) || null
}

export function normalizeCuteTheme (value) {
  if (isCuteThemeId(value)) return value
  if (value === 'classic') return 'classic'
  return DEFAULT_CUTE_THEME
}

export const CUTE_ICONS = {
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 5.3 3.4 7.7 8.7 8.7-5.3 1-7.7 3.4-8.7 8.7-1-5.3-3.4-7.7-8.7-8.7C8.6 9.7 11 7.3 12 2Z"/></svg>',
  sprout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9"/><path d="M12 12C8 12 5.5 9.8 5.5 6c4 0 6.5 2.2 6.5 6Z"/><path d="M12 15c4 0 6.5-2.2 6.5-6-4 0-6.5 2.2-6.5 6Z"/></svg>',
  heart: '<svg viewBox="0 0 40 40" fill="currentColor"><path d="M20 33C7.5 24.5 4 18.2 6.6 12.4 9.1 6.8 16.8 7.4 20 13c3.2-5.6 10.9-6.2 13.4-.6C36 18.2 32.5 24.5 20 33Z"/></svg>',
  star: '<svg viewBox="0 0 40 40" fill="currentColor"><path d="M20 3c1.8 9.4 5.6 13.2 15 15-9.4 1.8-13.2 5.6-15 15-1.8-9.4-5.6-13.2-15-15 9.4-1.8 13.2-5.6 15-15Z"/></svg>',
  leaf: '<svg viewBox="0 0 40 40" fill="none"><path d="M33 7C18 6 7 14 8 26c1 8 9 10 15 6 7-4 9-15 10-25Z" fill="currentColor"/><path d="M12 29c5-7 10-11 17-15" stroke="rgba(255,255,255,.8)" stroke-width="2.2" stroke-linecap="round"/></svg>',
  paw: '<svg viewBox="0 0 40 40" fill="currentColor"><ellipse cx="20" cy="25" rx="10" ry="8"/><ellipse cx="9" cy="16" rx="4" ry="5"/><ellipse cx="16" cy="10" rx="4" ry="5"/><ellipse cx="24" cy="10" rx="4" ry="5"/><ellipse cx="31" cy="16" rx="4" ry="5"/></svg>',
  dot: '<svg viewBox="0 0 40 40" fill="currentColor"><circle cx="20" cy="20" r="7"/><circle cx="34" cy="8" r="3"/><circle cx="6" cy="30" r="2.5"/></svg>'
}

export const CUTE_DECOR = {
  mochi: `<span class="cute-deco d1">${CUTE_ICONS.heart}</span><span class="cute-deco d2">${CUTE_ICONS.dot}</span><span class="cute-deco d3">${CUTE_ICONS.star}</span><span class="cute-deco d4">${CUTE_ICONS.heart}</span>`,
  mint: `<span class="cute-deco d1">${CUTE_ICONS.leaf}</span><span class="cute-deco d2">${CUTE_ICONS.dot}</span><span class="cute-deco d3">${CUTE_ICONS.leaf}</span><span class="cute-deco d4">${CUTE_ICONS.star}</span>`,
  bunny: `<span class="cute-deco d1">${CUTE_ICONS.star}</span><span class="cute-deco d2">${CUTE_ICONS.dot}</span><span class="cute-deco d3">${CUTE_ICONS.star}</span><span class="cute-deco d4">${CUTE_ICONS.dot}</span>`,
  cat: `<span class="cute-deco d1">${CUTE_ICONS.paw}</span><span class="cute-deco d2">${CUTE_ICONS.star}</span><span class="cute-deco d3">${CUTE_ICONS.paw}</span><span class="cute-deco d4">${CUTE_ICONS.dot}</span>`
}

export const CUTE_MASCOTS = {
  mochi: `
    <svg viewBox="0 0 240 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="120" cy="199" rx="60" ry="9" fill="#6B5048" opacity=".11"/>
      <g class="mascot-bob">
        <ellipse cx="82" cy="185" rx="17" ry="10" fill="#FFFDF8" stroke="#6B5048" stroke-width="4"/>
        <ellipse cx="158" cy="185" rx="17" ry="10" fill="#FFFDF8" stroke="#6B5048" stroke-width="4"/>
        <path d="M48 125C48 82 80 52 120 52C160 52 192 82 192 125C192 160 167 182 120 182C73 182 48 160 48 125Z" fill="#FFFBF4" stroke="#6B5048" stroke-width="4.5"/>
        <path d="M57 139C39 143 33 161 43 172C53 183 70 180 77 169" fill="#FFD9B8" stroke="#6B5048" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M183 139C201 143 207 161 197 172C187 183 170 180 163 169" fill="#FFD9B8" stroke="#6B5048" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M72 129C60 129 55 138 59 147M168 129C180 129 185 138 181 147" stroke="#6B5048" stroke-width="4" stroke-linecap="round"/>
        <path d="M118 53C114 38 125 30 136 34C129 39 128 47 131 53" fill="#FFFBF4" stroke="#6B5048" stroke-width="4" stroke-linejoin="round"/>
        <g transform="translate(158 60) rotate(10)">
          <path d="M0 7C-3 -2 -12 -1 -12 7C-12 15 -3 16 0 7Z" fill="#FF9FB2" stroke="#6B5048" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M0 7C3 -2 12 -1 12 7C12 15 3 16 0 7Z" fill="#FF9FB2" stroke="#6B5048" stroke-width="3.5" stroke-linejoin="round"/>
          <circle cx="0" cy="7" r="4" fill="#FFF6EC" stroke="#6B5048" stroke-width="3"/>
        </g>
        <path d="M86 119C91 112 99 112 104 119M136 119C141 112 149 112 154 119" stroke="#6B5048" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="79" cy="132" rx="10" ry="6" fill="#FFB6C4" opacity=".85"/>
        <ellipse cx="161" cy="132" rx="10" ry="6" fill="#FFB6C4" opacity=".85"/>
        <path d="M112 132C115 138 120 138 120 132C120 138 125 138 128 132" stroke="#6B5048" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M46 72C39 67 36 62 39 58C42 54 48 56 48 61C48 56 54 54 57 58C60 62 54 68 46 72Z" fill="#FF9FB2" opacity=".8"/>
        <path d="M193 76C188 72 186 68 189 65C191 62 195 64 195 67C195 64 199 62 201 65C204 68 199 73 193 76Z" fill="#EDBA64" opacity=".9"/>
      </g>
    </svg>`,
  mint: `
    <svg viewBox="0 0 240 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="120" cy="201" rx="58" ry="9" fill="#2F5546" opacity=".12"/>
      <g class="mascot-bob">
        <path d="M86 131C68 124 57 108 59 91M154 131C172 124 183 108 181 91" stroke="#2F5546" stroke-width="16" stroke-linecap="round"/>
        <path d="M86 131C68 124 57 108 59 91M154 131C172 124 183 108 181 91" stroke="#BCE8D2" stroke-width="8" stroke-linecap="round"/>
        <circle cx="58" cy="86" r="12" fill="#BCE8D2" stroke="#2F5546" stroke-width="4"/>
        <circle cx="182" cy="86" r="12" fill="#BCE8D2" stroke="#2F5546" stroke-width="4"/>
        <path d="M84 134C84 121 99 112 120 112C141 112 156 121 156 134L160 174C160 187 145 193 120 193C95 193 80 187 80 174L84 134Z" fill="#D3F1E0" stroke="#2F5546" stroke-width="4.5" stroke-linejoin="round"/>
        <ellipse cx="120" cy="158" rx="25" ry="27" fill="#FFF9EC"/>
        <ellipse cx="96" cy="186" rx="16" ry="10" fill="#D3F1E0" stroke="#2F5546" stroke-width="4"/>
        <ellipse cx="144" cy="186" rx="16" ry="10" fill="#D3F1E0" stroke="#2F5546" stroke-width="4"/>
        <circle cx="72" cy="62" r="23" fill="#BCE8D2" stroke="#2F5546" stroke-width="4.5"/>
        <circle cx="168" cy="62" r="23" fill="#BCE8D2" stroke="#2F5546" stroke-width="4.5"/>
        <circle cx="72" cy="62" r="11" fill="#FBE3B8"/>
        <circle cx="168" cy="62" r="11" fill="#FBE3B8"/>
        <circle cx="120" cy="93" r="58" fill="#BCE8D2" stroke="#2F5546" stroke-width="4.5"/>
        <path d="M120 36C120 28 120 23 120 17" stroke="#2F5546" stroke-width="4" stroke-linecap="round"/>
        <path d="M120 22C111 12 101 13 95 18C102 27 111 28 120 25Z" fill="#72C79E" stroke="#2F5546" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M120 24C129 14 139 15 145 20C138 29 129 30 120 27Z" fill="#8BD5B2" stroke="#2F5546" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="96" cy="92" r="5" fill="#2F5546"/>
        <circle cx="144" cy="92" r="5" fill="#2F5546"/>
        <circle cx="97.6" cy="90" r="1.5" fill="#FFF9EC"/>
        <circle cx="145.6" cy="90" r="1.5" fill="#FFF9EC"/>
        <ellipse cx="120" cy="110" rx="22" ry="16" fill="#FFF9EC" stroke="#2F5546" stroke-width="3.5"/>
        <ellipse cx="120" cy="104" rx="6" ry="4" fill="#2F5546"/>
        <path d="M120 108V113M120 113C116 118 111 117 109 114M120 113C124 118 129 117 131 114" stroke="#2F5546" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="78" cy="108" r="9" fill="#FFB6A3" opacity=".8"/>
        <circle cx="162" cy="108" r="9" fill="#FFB6A3" opacity=".8"/>
      </g>
    </svg>`,
  bunny: `
    <svg viewBox="0 0 240 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="120" cy="202" rx="55" ry="8" fill="#11122B" opacity=".3"/>
      <path d="M174 35C132 51 111 94 128 134C144 170 191 181 217 152C193 171 156 156 146 125C137 94 154 61 174 35Z" fill="#FFE49A" stroke="#46406F" stroke-width="4" stroke-linejoin="round"/>
      <g class="mascot-bob">
        <ellipse cx="101" cy="54" rx="17" ry="44" transform="rotate(-10 101 54)" fill="#FFF8EC" stroke="#46406F" stroke-width="4.5"/>
        <ellipse cx="142" cy="52" rx="17" ry="44" transform="rotate(8 142 52)" fill="#FFF8EC" stroke="#46406F" stroke-width="4.5"/>
        <ellipse cx="101" cy="56" rx="7" ry="27" transform="rotate(-10 101 56)" fill="#F4C4D8"/>
        <ellipse cx="142" cy="54" rx="7" ry="27" transform="rotate(8 142 54)" fill="#F4C4D8"/>
        <path d="M78 144C78 121 96 111 120 111C144 111 162 121 162 144L168 181C168 192 157 198 145 198H95C83 198 72 192 72 181L78 144Z" fill="#BDB0F4" stroke="#46406F" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M105 113L120 128L135 113" stroke="#46406F" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="120" cy="146" r="3" fill="#FFF8EC"/>
        <circle cx="120" cy="160" r="3" fill="#FFF8EC"/>
        <ellipse cx="99" cy="196" rx="16" ry="9" fill="#FFF8EC" stroke="#46406F" stroke-width="4"/>
        <ellipse cx="141" cy="196" rx="16" ry="9" fill="#FFF8EC" stroke="#46406F" stroke-width="4"/>
        <ellipse cx="120" cy="92" rx="49" ry="45" fill="#FFF8EC" stroke="#46406F" stroke-width="4.5"/>
        <ellipse cx="101" cy="92" rx="4.5" ry="6" fill="#46406F"/>
        <ellipse cx="139" cy="92" rx="4.5" ry="6" fill="#46406F"/>
        <circle cx="102.5" cy="89.5" r="1.5" fill="#FFF8EC"/>
        <circle cx="140.5" cy="89.5" r="1.5" fill="#FFF8EC"/>
        <path d="M116 102C118 105 122 105 124 102" stroke="#46406F" stroke-width="3" stroke-linecap="round"/>
        <path d="M120 104V109M120 109C116 114 111 113 109 110M120 109C124 114 129 113 131 110" stroke="#46406F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="84" cy="104" r="8" fill="#F7B6CE" opacity=".85"/>
        <circle cx="156" cy="104" r="8" fill="#F7B6CE" opacity=".85"/>
        <path d="M150 53L153 61L161 64L153 67L150 75L147 67L139 64L147 61Z" fill="#FFE49A" stroke="#46406F" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M96 148C106 150 112 155 116 160M144 148C134 150 128 155 124 160" stroke="#46406F" stroke-width="4" stroke-linecap="round"/>
        <path d="M120 148L123 155L131 156L125 161L127 169L120 165L113 169L115 161L109 156L117 155Z" fill="#FFE49A" stroke="#46406F" stroke-width="3" stroke-linejoin="round"/>
      </g>
    </svg>`,
  cat: `
    <svg viewBox="0 0 240 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="120" cy="201" rx="56" ry="9" fill="#6B433C" opacity=".12"/>
      <g class="mascot-bob">
        <path d="M162 166C191 166 204 150 198 131C193 115 174 116 172 131" stroke="#6B433C" stroke-width="17" stroke-linecap="round"/>
        <path d="M162 166C191 166 204 150 198 131C193 115 174 116 172 131" stroke="#FFD1B5" stroke-width="9" stroke-linecap="round"/>
        <path d="M78 136C78 118 96 110 120 110C144 110 162 118 162 136L166 174C166 188 151 194 120 194C89 194 74 188 74 174L78 136Z" fill="#FFF3E6" stroke="#6B433C" stroke-width="4.5" stroke-linejoin="round"/>
        <ellipse cx="120" cy="160" rx="27" ry="24" fill="#FFE2CC"/>
        <ellipse cx="96" cy="187" rx="17" ry="10" fill="#FFD1B5" stroke="#6B433C" stroke-width="4"/>
        <ellipse cx="144" cy="187" rx="17" ry="10" fill="#FFD1B5" stroke="#6B433C" stroke-width="4"/>
        <path d="M72 67L78 27L108 52Z" fill="#FFD1B5" stroke="#6B433C" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M168 67L162 27L132 52Z" fill="#FFD1B5" stroke="#6B433C" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M77 58L80 38L96 51Z" fill="#FFAEB5"/>
        <path d="M163 58L160 38L144 51Z" fill="#FFAEB5"/>
        <ellipse cx="120" cy="92" rx="58" ry="50" fill="#FFD1B5" stroke="#6B433C" stroke-width="4.5"/>
        <ellipse cx="120" cy="108" rx="27" ry="20" fill="#FFF8F1"/>
        <path d="M88 92C93 85 101 85 106 92M134 92C139 85 147 85 152 92" stroke="#6B433C" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M115 101C117 98 123 98 125 101C123 105 117 105 115 101Z" fill="#FF8D8D" stroke="#6B433C" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M120 105C120 110 114 112 110 109M120 105C120 110 126 112 130 109" stroke="#6B433C" stroke-width="3" stroke-linecap="round"/>
        <path d="M72 104L55 100M73 112L57 115M168 104L185 100M167 112L183 115" stroke="#6B433C" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="84" cy="107" rx="9" ry="5.5" fill="#FFA3A3" opacity=".8"/>
        <ellipse cx="156" cy="107" rx="9" ry="5.5" fill="#FFA3A3" opacity=".8"/>
        <circle cx="144" cy="46" r="17" fill="#FFB39B" stroke="#6B433C" stroke-width="4"/>
        <path d="M144 31C144 22 153 18 162 21C159 29 152 33 144 33" fill="#8FD4B1" stroke="#6B433C" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M136 42C139 36 145 33 151 33" stroke="#FFE5D8" stroke-width="3" stroke-linecap="round" opacity=".8"/>
        <path d="M161 140C170 132 176 125 174 117" stroke="#6B433C" stroke-width="14" stroke-linecap="round"/>
        <path d="M161 140C170 132 176 125 174 117" stroke="#FFD1B5" stroke-width="7" stroke-linecap="round"/>
      </g>
    </svg>`
}

export const CUTE_FACES = {
  mochi: '<svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 31C10 17 18 10 30 10s20 7 20 21c0 12-7 19-20 19S10 43 10 31Z" fill="#FFFBF4" stroke="#6B5048" stroke-width="3.2"/><path d="M21 31c2-3 5-3 7 0M32 31c2-3 5-3 7 0" stroke="#6B5048" stroke-width="2.8" stroke-linecap="round"/><circle cx="19" cy="36" r="3.5" fill="#FFB6C4"/><circle cx="41" cy="36" r="3.5" fill="#FFB6C4"/><path d="M28 37c1 1.6 3 1.6 4 0" stroke="#6B5048" stroke-width="2" stroke-linecap="round"/></svg>',
  mint: '<svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="16" cy="17" r="8" fill="#BCE8D2" stroke="#2F5546" stroke-width="3"/><circle cx="44" cy="17" r="8" fill="#BCE8D2" stroke="#2F5546" stroke-width="3"/><circle cx="30" cy="32" r="18" fill="#BCE8D2" stroke="#2F5546" stroke-width="3"/><circle cx="24" cy="30" r="2.2" fill="#2F5546"/><circle cx="36" cy="30" r="2.2" fill="#2F5546"/><ellipse cx="30" cy="38" rx="7" ry="5" fill="#FFF9EC"/><ellipse cx="30" cy="36" rx="2.5" ry="1.8" fill="#2F5546"/><path d="M30 41c0 1.5-1.5 2-2.7 1.4M30 41c0 1.5 1.5 2 2.7 1.4" stroke="#2F5546" stroke-width="1.8" stroke-linecap="round"/></svg>',
  bunny: '<svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="21" cy="18" rx="5.5" ry="14" fill="#FFF8EC" stroke="#46406F" stroke-width="3"/><ellipse cx="39" cy="18" rx="5.5" ry="14" fill="#FFF8EC" stroke="#46406F" stroke-width="3"/><ellipse cx="21" cy="19" rx="2.2" ry="8" fill="#F4C4D8"/><ellipse cx="39" cy="19" rx="2.2" ry="8" fill="#F4C4D8"/><ellipse cx="30" cy="36" rx="17" ry="15" fill="#FFF8EC" stroke="#46406F" stroke-width="3"/><circle cx="24" cy="35" r="2.2" fill="#46406F"/><circle cx="36" cy="35" r="2.2" fill="#46406F"/><path d="M28 41c1.2 1.5 2.8 1.5 4 0" stroke="#46406F" stroke-width="2.2" stroke-linecap="round"/><circle cx="19" cy="40" r="2.5" fill="#F7B6CE"/><circle cx="41" cy="40" r="2.5" fill="#F7B6CE"/></svg>',
  cat: '<svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 25 15 9l11 8z" fill="#FFD1B5" stroke="#6B433C" stroke-width="3" stroke-linejoin="round"/><path d="M47 25 45 9 34 17z" fill="#FFD1B5" stroke="#6B433C" stroke-width="3" stroke-linejoin="round"/><ellipse cx="30" cy="34" rx="19" ry="16" fill="#FFD1B5" stroke="#6B433C" stroke-width="3"/><ellipse cx="30" cy="39" rx="9" ry="6.5" fill="#FFF8F1"/><path d="M21 33c2-2.5 5-2.5 7 0M32 33c2-2.5 5-2.5 7 0" stroke="#6B433C" stroke-width="2.5" stroke-linecap="round"/><path d="M27 37h6l-3 3z" fill="#FF8D8D"/><path d="M30 40c0 2.4-2.4 3-4 2M30 40c0 2.4 2.4 3 4 2" stroke="#6B433C" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="39" r="2.5" fill="#FFA3A3"/><circle cx="42" cy="39" r="2.5" fill="#FFA3A3"/></svg>'
}
