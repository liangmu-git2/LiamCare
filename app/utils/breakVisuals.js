// Shared visuals for mini and long break windows: background image,
// breathing guide, lower-back tip and "today's break count" badge.

export function applyBreakBackground (extras = {}) {
  if (!extras.backgroundUrl) return
  document.body.classList.add('has-background')
  document.body.style.setProperty('--break-background', `url("${extras.backgroundUrl}")`)
  document.body.style.backgroundColor = '#151515'
}

export async function applyBreakExtras (extras = {}) {
  const healthTip = document.querySelector('#healthTip')
  if (healthTip) {
    if (extras.healthTip) {
      healthTip.textContent = await window.i18next.t('break.healthTipWithText', { text: extras.healthTip })
      healthTip.classList.remove('hidden')
    }
  }

  const sessionBadge = document.querySelector('#sessionBadge')
  if (sessionBadge && extras.sessionLabel) {
    sessionBadge.textContent = extras.sessionLabel
    sessionBadge.classList.remove('hidden')
  }

  const breathGuide = document.querySelector('#breathGuide')
  if (breathGuide && extras.breathingGuide) {
    breathGuide.classList.remove('hidden')
    const breathLabel = document.querySelector('#breathLabel')
    const inhaleText = await window.i18next.t('break.inhale')
    const exhaleText = await window.i18next.t('break.exhale')
    const breathStart = Date.now()
    const updateBreath = () => {
      if (!breathLabel) return
      const phase = ((Date.now() - breathStart) % 10000) / 1000
      const text = phase < 4 ? inhaleText : exhaleText
      if (breathLabel.textContent !== text) {
        breathLabel.textContent = text
      }
    }
    updateBreath()
    setInterval(updateBreath, 200)
  }
}
