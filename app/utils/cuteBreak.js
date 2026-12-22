// Shared cute-theme rest screen for both mini breaks and long breaks.
import createRunOnce from './runOnce.js'
import {
  CUTE_DECOR,
  CUTE_ICONS,
  CUTE_MASCOTS,
  getCuteTheme
} from './cuteThemes.js'

const TEMPLATE = `
  <div class="cute-photo" aria-hidden="true"></div>
  <div class="cute-decor" id="cuteDecor" aria-hidden="true"></div>
  <div class="cute-stage">
    <section class="cute-left">
      <div class="cute-session-pill" id="cuteSession"></div>
      <div class="cute-breath-zone">
        <div class="cute-breath-ring" aria-hidden="true"></div>
        <span class="cute-breath-label" id="cuteBreathLabel" aria-hidden="true"></span>
        <div class="cute-mascot" id="cuteMascot" aria-hidden="true"></div>
      </div>
      <h1 class="cute-headline" id="cuteHeadline"></h1>
      <div class="cute-sub" id="cuteSub"></div>
      <div class="cute-tip-pill hidden" id="cuteTipPill">
        <span class="cute-tip-label" id="cuteTipLabel"></span>
        <span class="cute-tip-text" id="cuteTipText"></span>
      </div>
      <p class="cute-health-note hidden" id="cuteHealthNote"></p>
    </section>
    <section class="cute-right">
      <div class="cute-timer-card">
        <div class="cute-timer-kicker">
          <span id="cuteTimerLabel"></span>
          <span id="cuteTimerType"></span>
        </div>
        <strong id="cuteTimer">00:00</strong>
        <div class="cute-timer-progress"><i id="cuteTimerBar"></i></div>
        <span class="cute-timer-note" id="cuteTimerNote"></span>
      </div>
      <div class="cute-actions">
        <button type="button" class="cute-btn primary" id="cuteDone"></button>
        <button type="button" class="cute-btn ghost hidden" id="cutePostpone"></button>
        <button type="button" class="cute-btn text hidden" id="cuteSkip"></button>
      </div>
      <div class="cute-goal-card">
        <span class="cute-goal-icon" id="cuteGoalIcon"></span>
        <div>
          <b id="cuteGoalTitle"></b>
          <span id="cuteGoalText"></span>
        </div>
      </div>
    </section>
  </div>`

function formatClock (milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function bindRichContent (container) {
  container.querySelectorAll('a').forEach(anchor => {
    anchor.onclick = (event) => {
      event.preventDefault()
      window.electronApi.openExternal(anchor.href)
    }
  })
  container.querySelectorAll('img').forEach(async img => {
    const src = img.getAttribute('src') || ''
    const resolved = await window.electronApi.resolveLocalImage(src)
    if (resolved) {
      img.src = resolved
    } else {
      img.remove()
    }
  })
}

export async function initCuteBreak ({
  kind,
  themeId,
  idea,
  started,
  duration,
  extras = {},
  strictMode,
  postpone,
  postponePercent
}) {
  const theme = getCuteTheme(themeId)
  const root = document.querySelector('#cuteBreak')
  if (!theme || !root) return null

  const isLong = kind === 'long'
  const t = (key, options) => window.i18next.t(key, options)

  root.innerHTML = TEMPLATE
  root.dataset.cuteTheme = theme.id
  root.dataset.breakType = kind
  root.classList.remove('hidden')
  document.body.classList.add('cute-mode')
  document.body.dataset.cuteTheme = theme.id

  const $ = (selector) => root.querySelector(selector)
  const sessionEl = $('#cuteSession')
  const headEl = $('#cuteHeadline')
  const subEl = $('#cuteSub')
  const tipPillEl = $('#cuteTipPill')
  const tipLabelEl = $('#cuteTipLabel')
  const tipTextEl = $('#cuteTipText')
  const healthNoteEl = $('#cuteHealthNote')
  const breathLabelEl = $('#cuteBreathLabel')
  const mascotEl = $('#cuteMascot')
  const decorEl = $('#cuteDecor')
  const timerLabelEl = $('#cuteTimerLabel')
  const timerTypeEl = $('#cuteTimerType')
  const timerEl = $('#cuteTimer')
  const timerBarEl = $('#cuteTimerBar')
  const timerNoteEl = $('#cuteTimerNote')
  const doneBtn = $('#cuteDone')
  const postponeBtn = $('#cutePostpone')
  const skipBtn = $('#cuteSkip')
  const goalTitleEl = $('#cuteGoalTitle')
  const goalTextEl = $('#cuteGoalText')
  const goalIconEl = $('#cuteGoalIcon')

  const themeBase = `break.cute.themes.${theme.id}`
  const [
    headlineText, subText, remainingLabel, elapsedLabel, typeLabel,
    breatheNote, stretchNote, doneMini, doneLong, doneManual, skipLabel,
    tipLabel, goalTitle, goalText, inhaleText, exhaleText, healthTipPrefix,
    postponeTime
  ] = await Promise.all([
    t(`${themeBase}.headline`),
    t(`${themeBase}.sub`),
    t('break.cute.remaining'),
    t('break.cute.elapsed'),
    t(isLong ? 'break.cute.longBreak' : 'break.cute.miniBreak'),
    t('break.cute.breatheNote'),
    t('break.cute.stretchNote'),
    t('break.cute.doneMini'),
    t('break.cute.doneLong'),
    t('break.cute.doneManual'),
    t('break.cute.skip'),
    t('break.cute.tipLabel'),
    t('break.cute.goalTitle'),
    t('break.cute.goalText', { count: extras.todayCount ?? Math.max(0, (extras.sessionCount || 1) - 1) }),
    t('break.inhale'),
    t('break.exhale'),
    t('break.healthTipWithText', { text: '|' }),
    window.settings.get(isLong ? 'breakPostponeTime' : 'microbreakPostponeTime')
  ])

  const postponeMinutes = Math.max(1, Math.round((Number(postponeTime) || 120000) / 60000))
  const postponeLabel = await t('break.cute.postpone', { minutes: postponeMinutes })

  // Session + goal badges
  sessionEl.innerHTML = `<b>${extras.sessionLabel || ''}</b>`
  goalTitleEl.textContent = goalTitle
  goalTextEl.textContent = goalText
  goalIconEl.innerHTML = CUTE_ICONS.sprout

  // Artwork
  mascotEl.innerHTML = CUTE_MASCOTS[theme.id]
  decorEl.innerHTML = CUTE_DECOR[theme.id]

  // Copy: theme headline / subtitle, with the actual break idea shown as the tip.
  let tipText = ''
  let healthNote = ''
  if (isLong) {
    const ideaTitle = Array.isArray(idea) ? window.breaks.sanitizeIdea(idea[0] || '') : ''
    const ideaBody = Array.isArray(idea) ? window.breaks.sanitizeIdea(idea[1] || '') : window.breaks.sanitizeIdea(idea || '')
    headEl.innerHTML = ideaTitle || headlineText
    subEl.innerHTML = ideaBody || subText
    if (extras.healthTip) tipText = extras.healthTip
  } else {
    headEl.innerHTML = headlineText
    subEl.innerHTML = subText
    const ideaText = window.breaks.sanitizeIdea(Array.isArray(idea) ? (idea[0] || '') : (idea || ''))
    if (ideaText) {
      tipText = ideaText
      if (extras.healthTip) healthNote = extras.healthTip
    } else if (extras.healthTip) {
      tipText = extras.healthTip
    }
  }
  if (tipText) {
    tipLabelEl.textContent = tipLabel
    tipTextEl.innerHTML = tipText
    tipPillEl.classList.remove('hidden')
  }
  if (healthNote) {
    healthNoteEl.textContent = healthTipPrefix.replace('|', healthNote)
    healthNoteEl.classList.remove('hidden')
  }
  bindRichContent(root)

  // Breathing guide
  const breathingEnabled = !!extras.breathingGuide
  if (breathingEnabled) {
    breathLabelEl.innerHTML = `<span class="inhale">${inhaleText}</span><span class="exhale">${exhaleText}</span>`
    timerNoteEl.innerHTML = `${CUTE_ICONS.spark}<span>${breatheNote}</span>`
  } else {
    root.classList.add('no-breath')
    timerNoteEl.innerHTML = `${CUTE_ICONS.spark}<span>${stretchNote}</span>`
  }

  // Photo backgrounds are blended softly into the theme colour so the theme stays readable.
  if (extras.backgroundUrl) {
    root.classList.add('has-photo')
    root.style.setProperty('--cute-bg-image', `url("${extras.backgroundUrl}")`)
  }

  let manualAwaiting = false
  let lastClockText = ''
  let lastProgress = -1
  let lastVisualState = ''
  const runOnce = createRunOnce()

  doneBtn.onclick = runOnce(() => window.breaks.finishBreak(manualAwaiting))
  postponeBtn.onclick = runOnce(() => window.breaks.postponeBreak())
  skipBtn.onclick = runOnce(() => window.breaks.finishBreak(manualAwaiting))

  const update = (passed, isManualAwaiting = false) => {
    manualAwaiting = manualAwaiting || isManualAwaiting
    const remaining = Math.max(0, duration - passed)
    const clockText = formatClock(manualAwaiting ? passed : remaining)
    if (clockText !== lastClockText) {
      lastClockText = clockText
      timerEl.textContent = clockText
    }
    const progress = manualAwaiting ? 0 : Math.max(0, Math.min(100, duration > 0 ? remaining / duration * 100 : 0))
    if (Math.abs(progress - lastProgress) > 0.05) {
      lastProgress = progress
      timerBarEl.style.width = `${progress.toFixed(2)}%`
    }
    const passedPercent = duration > 0 ? passed / duration * 100 : 100
    const canPostponeNow = !manualAwaiting && window.utils.canPostpone(postpone, passedPercent, postponePercent)
    const canSkipNow = !manualAwaiting && window.utils.canSkip(strictMode, postpone, passedPercent, postponePercent)
    const canDoneNow = manualAwaiting || canSkipNow
    const visualState = [manualAwaiting, canPostponeNow, canSkipNow].join('|')
    if (visualState !== lastVisualState) {
      lastVisualState = visualState
      postponeBtn.classList.toggle('hidden', !canPostponeNow)
      skipBtn.classList.toggle('hidden', !canSkipNow)
      doneBtn.disabled = !canDoneNow
      doneBtn.classList.toggle('is-waiting', !canDoneNow)
      doneBtn.textContent = manualAwaiting ? doneManual : (isLong ? doneLong : doneMini)
      postponeBtn.textContent = postponeLabel
      skipBtn.textContent = skipLabel
      timerLabelEl.textContent = manualAwaiting ? elapsedLabel : remainingLabel
      timerTypeEl.textContent = manualAwaiting ? '' : typeLabel
    }
  }

  update(Math.max(0, Date.now() - started), false)

  return {
    update,
    enterManualAwaiting () {
      manualAwaiting = true
    }
  }
}
