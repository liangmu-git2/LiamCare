import { CUTE_FACES, CUTE_THEMES, isCuteThemeId, normalizeCuteTheme } from './utils/cuteThemes.js'
import { setSameWidths } from './utils/sameWidths.js'
import { buildWorkSchedulePreview, formatMinutes, isValidTimeRange } from './utils/workSchedule.js'
import HtmlTranslate from './utils/htmlTranslate.js'

import './platform.js'

let eventsAttached = false

function renderCuteThemePicker () {
  const grid = document.querySelector('#cuteThemeGrid')
  if (!grid) return
  grid.innerHTML = CUTE_THEMES.map(theme => `
    <label class="cute-theme-tile" data-cute-tile="${theme.id}" style="--tile-bg:${theme.previewBg};--tile-accent:${theme.previewAccent};--tile-soft:${theme.previewSoft};--tile-ink:${theme.previewInk};--tile-line:${theme.previewLine}">
      <input type="radio" name="cuteTheme" value="${theme.id}" id="cuteTheme-${theme.id}">
      <span class="cute-tile-frame">
        <span class="cute-tile-preview">
          <span class="cute-tile-deco a"></span>
          <span class="cute-tile-deco b"></span>
          <span class="cute-tile-face">${CUTE_FACES[theme.id] || ''}</span>
          <span class="cute-tile-check">✓</span>
        </span>
        <span class="cute-tile-meta">
          <span class="cute-tile-en" data-i18next="preferences.theme.cuteEn.${theme.id}"></span>
          <b class="cute-tile-name" data-i18next="preferences.theme.cuteName.${theme.id}"></b>
          <span class="cute-tile-desc" data-i18next="preferences.theme.cuteDesc.${theme.id}"></span>
          <span class="cute-tile-palette">${theme.palette.map(color => `<i style="background:${color}"></i>`).join('')}</span>
        </span>
      </span>
    </label>`).join('')
}

function applyPreferencesCuteTheme (theme) {
  const selected = isCuteThemeId(theme) ? theme : 'classic'
  document.body.dataset.cuteTheme = selected
}

window.onload = async (e) => {
  const settings = await window.settings.currentSettings()

  if (settings.hideStrictModePreferences) {
    document.querySelectorAll('[data-strict-mode]').forEach(element => {
      element.classList.add('hidden')
    })
    document.querySelector('#enablePostponeLong').closest('div').style.marginBottom = '56px'
  }

  if (settings.hidePreferencesFileLocation) {
    document.querySelectorAll('[data-preferences-file]').forEach(element => {
      element.classList.add('hidden')
    })
  }

  renderCuteThemePicker()
  new HtmlTranslate(document).translate()
  setTimeout(() => { eventsAttached = true }, 500)

  if (settings.customPreferencesMessage) {
    const customMessageDiv = document.createElement('div')
    customMessageDiv.className = 'custom-message'
    customMessageDiv.textContent = settings.customPreferencesMessage
    document.querySelector('.navigation').parentNode.insertBefore(customMessageDiv, document.querySelector('.navigation').nextSibling)
  }

  if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    const imagesWithDarkVersion = document.querySelectorAll('[data-has-dark-version]')
    imagesWithDarkVersion.forEach(image => {
      // replace last occurance https://github.com/electron-userland/electron-builder/issues/5152
      const newSource = image.src.replace(/.([^.]*)$/, '-dark.' + '$1')
      image.src = newSource
    })
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    const imagesWithDarkVersion = document.querySelectorAll('[data-has-dark-version]')
    if (event.matches) {
      imagesWithDarkVersion.forEach(image => {
        const newSource = image.src.replace(/.([^.]*)$/, '-dark.' + '$1')
        image.src = newSource
      })
    } else {
      imagesWithDarkVersion.forEach(image => {
        const newSource = image.src.replace('-dark.', '.')
        image.src = newSource
      })
    }
  })

  document.ondragover = event =>
    event.preventDefault()

  document.ondrop = event =>
    event.preventDefault()

  document.onkeydown = async event => {
    if (event.key === 'd' && (event.ctrlKey || event.metaKey)) {
      const [
        reference, timeleft, breaknumber,
        postponesnumber, settingsfile, logsfile, doNotDisturb, imagesfolder
      ] = await window.stretchly.showDebug()
      const debugInfo = document.querySelector('.debug > :first-child')
      if (!debugInfo.classList.contains('hidden')) {
        debugInfo.classList.add('hidden')
      } else {
        debugInfo.classList.remove('hidden')
        document.querySelector('#reference').innerHTML = reference
        document.querySelector('#timeleft').innerHTML = timeleft
        document.querySelector('#breakNumber').innerHTML = breaknumber
        document.querySelector('#postponesNumber').innerHTML = postponesnumber
        document.querySelector('#settingsfile').innerHTML = settingsfile
        document.querySelector('#logsfile').innerHTML = logsfile
        document.querySelector('#imagesfolder').innerHTML = imagesfolder
        document.querySelector('#donotdisturb').innerHTML = doNotDisturb
        document.querySelector('#node').innerHTML = await window.runtime.node()
        document.querySelector('#chrome').innerHTML = await window.runtime.chrome()
        document.querySelector('#electron').innerHTML = await window.runtime.electron()
        document.querySelector('#platform').innerHTML = await window.runtime.platform()
        document.querySelector('#windowsStore').innerHTML = await window.runtime.windowsStore() || false
        document.querySelector('#windowsPortable').innerHTML = await window.runtime.windowsPortable() || false
      }
    }
  }

  window.stretchly.onTranslate(async () => {
    new HtmlTranslate(document).translate()
    document.querySelectorAll('input[type="range"]').forEach(async range => {
      const settings = await window.settings.currentSettings()
      const divisor = range.dataset.divisor
      const output = range.closest('div').querySelector('output')
      range.value = settings[range.name] / divisor
      const unit = output.dataset.unit
      output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
      document.querySelector('#longBreakEvery').closest('div').querySelector('output')
        .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(realBreakInterval()) })
    })
  })

  document.querySelector('.debug button').onclick = async (event) => {
    event.preventDefault()
    const toCopy = document.querySelector('#to-copy')
    await navigator.clipboard.writeText(toCopy.textContent)
    const copiedEl = document.createElement('span')
    copiedEl.innerHTML = ' copied!'
    event.target.parentNode.appendChild(copiedEl)
    setTimeout(() => copiedEl.remove(), 1275)
  }

  document.querySelectorAll('.navigation a').forEach(element => {
    element.onclick = event => {
      event.preventDefault()
      event.target.closest('.navigation').childNodes.forEach(link => {
        if (link.classList) {
          link.classList.remove('active')
        }
      })
      event.target.closest('a').classList.add('active')

      const toBeDisplayed = document.querySelector(`.${event.target.closest('[data-section]').getAttribute('data-section')}`)
      document.querySelectorAll('body > div:not(.custom-message)').forEach(section => {
        if (section !== toBeDisplayed) {
          section.classList.add('hidden')
        } else {
          section.classList.remove('hidden')
        }
      })

      setSameWidths()
    }
  })

  document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    const isNegative = checkbox.classList.contains('negative')
    checkbox.checked = isNegative ? !settings[checkbox.value] : settings[checkbox.value]
    if (!eventsAttached) {
      checkbox.onchange = (event) =>
        window.settings.saveSettings(checkbox.value,
          isNegative ? !checkbox.checked : checkbox.checked)
    }
  })

  const showIdeasCheckbox = document.querySelector('#showIdeas')
  const breakIdeasRow = document.querySelector('#breakIdeasRow')
  const breakIdeasInput = document.querySelector('#microbreakIdeas')
  const ideasToText = (ideas) => (ideas || [])
    .filter(idea => idea && idea.enabled !== false && typeof idea.data === 'string')
    .map(idea => idea.data)
    .join('\n')
  const saveBreakIdeas = () => {
    const ideas = breakIdeasInput.value
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length > 0)
    if (ideas.length === 0) {
      return false
    }
    window.settings.saveSettings('useIdeasFromSettings', true)
    window.settings.saveSettings('microbreakIdeas', ideas.map(data => ({ data, enabled: true })))
    return true
  }
  breakIdeasInput.value = ideasToText(settings.microbreakIdeas)
  const toggleBreakIdeasRow = () => {
    breakIdeasRow.classList.toggle('hidden', !showIdeasCheckbox.checked)
  }
  toggleBreakIdeasRow()
  if (!eventsAttached) {
    showIdeasCheckbox.addEventListener('change', toggleBreakIdeasRow)
    breakIdeasInput.onchange = () => {
      if (!saveBreakIdeas()) {
        breakIdeasInput.value = ideasToText(settings.microbreakIdeas)
      }
    }
  }
  window.addEventListener('beforeunload', () => {
    saveBreakIdeas()
  })

  document.querySelectorAll('input[type="radio"]').forEach(radio => {
    let value
    switch (radio.value) {
      case 'true':
        value = true
        break
      case 'false':
        value = false
        break
      default:
        value = radio.value
    }
    radio.checked = settings[radio.name] === value
    if (!eventsAttached) {
      radio.onchange = (event) => {
        window.settings.saveSettings(radio.name, value)
      }
    }
  })

  const cuteThemeRadios = [...document.querySelectorAll('input[name="cuteTheme"]')]
  const activeCuteTheme = normalizeCuteTheme(settings.cuteTheme)
  cuteThemeRadios.forEach(radio => {
    radio.checked = radio.value === activeCuteTheme
  })
  applyPreferencesCuteTheme(activeCuteTheme)
  if (!eventsAttached) {
    cuteThemeRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.checked) applyPreferencesCuteTheme(radio.value)
      })
    })
    // Choosing a classic colour is an explicit switch back to the classic look.
    document.querySelectorAll('input[name="mainColor"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return
        const classicRadio = document.querySelector('#cuteThemeClassic')
        if (classicRadio && !classicRadio.checked) {
          classicRadio.checked = true
          window.settings.saveSettings('cuteTheme', 'classic')
          applyPreferencesCuteTheme('classic')
        }
      })
    })
  }

  const backgroundRadios = [...document.querySelectorAll('input[name="breakBackground"]')]
  const customBackgroundRadio = document.querySelector('#bgCustom')
  const customBackgroundThumb = document.querySelector('#customBackgroundThumb')
  const chooseCustomBackgroundButton = document.querySelector('#chooseCustomBackground')
  let hasCustomBackground = false
  let lastBackgroundChoice = settings.breakBackground === 'custom' ? 'theme' : (settings.breakBackground || 'theme')
  const selectBackgroundRadio = (value) => {
    const radio = backgroundRadios.find(item => item.value === value)
    if (radio) radio.checked = true
  }
  const updateCustomThumb = (dataUrl) => {
    if (!dataUrl) return
    customBackgroundThumb.src = dataUrl
    customBackgroundThumb.classList.remove('hidden')
    const plus = customBackgroundThumb.parentElement.querySelector('.bg-plus')
    if (plus) plus.classList.add('hidden')
  }
  window.stretchly.getCustomBackgroundPreview().then((dataUrl) => {
    if (dataUrl) {
      hasCustomBackground = true
      updateCustomThumb(dataUrl)
    }
  })
  if (!backgroundRadios.some(radio => radio.checked)) {
    selectBackgroundRadio(settings.breakBackground || 'theme')
  }
  const pickCustomBackground = async () => {
    const dataUrl = await window.stretchly.chooseCustomBackground()
    if (!dataUrl) return false
    hasCustomBackground = true
    updateCustomThumb(dataUrl)
    customBackgroundRadio.checked = true
    return true
  }
  backgroundRadios.forEach(radio => {
    radio.addEventListener('change', async () => {
      if (!radio.checked) return
      if (radio.value === 'custom') {
        if (!hasCustomBackground) {
          if (!await pickCustomBackground()) {
            selectBackgroundRadio(lastBackgroundChoice)
            window.settings.saveSettings('breakBackground', lastBackgroundChoice)
          }
        }
        return
      }
      lastBackgroundChoice = radio.value
    })
  })
  if (!eventsAttached) {
    chooseCustomBackgroundButton.onclick = async () => {
      if (await pickCustomBackground()) {
        window.settings.saveSettings('breakBackground', 'custom')
        lastBackgroundChoice = 'custom'
      }
    }
  }

  const refreshStats = async () => {
    const stats = await window.stretchly.getBreakStats()
    document.querySelector('#statsTodayCount').textContent = stats.todayCount
    document.querySelector('#statsTodayActive').textContent = Number((stats.todaySeconds / 60).toFixed(1))
    document.querySelector('#statsStreak').textContent = stats.streak
  }
  await refreshStats()
  window.addEventListener('focus', refreshStats)
  setInterval(refreshStats, 15000)

  document.querySelector('#language').value = settings.language
  if (!eventsAttached) {
    document.querySelector('#language').onchange = (event) => {
      window.settings.saveSettings('language', event.target.value)
    }
  }

  document.querySelector('#trayIconStyle').value = settings.trayIconStyle
  if (!eventsAttached) {
    document.querySelector('#trayIconStyle').onchange = (event) => {
      window.settings.saveSettings('trayIconStyle', event.target.value)
    }
  }

  document.querySelectorAll('input[type="range"]').forEach(async range => {
    const divisor = range.dataset.divisor
    const output = range.closest('div').querySelector('output')
    range.value = settings[range.name] / divisor
    const unit = output.dataset.unit
    output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
    document.querySelector('#longBreakEvery').closest('div').querySelector('output')
      .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(realBreakInterval()) })
    if (!eventsAttached) {
      range.onchange = async event => {
        output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
        document.querySelector('#longBreakEvery').closest('div').querySelector('output')
          .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(realBreakInterval()) })
        window.settings.saveSettings(range.name, range.value * divisor)
      }
      range.oninput = async event => {
        output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
        document.querySelector('#longBreakEvery').closest('div').querySelector('output')
          .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(realBreakInterval()) })
      }
    }
  })

  await initWorkSchedule(settings)

  document.querySelectorAll('.sounds img').forEach(preview => {
    if (!eventsAttached) {
      preview.onclick = (event) =>
        window.stretchly.playSound(preview.closest('div').querySelector('input').value)
    }
  })

  document.querySelectorAll('.enabletype').forEach((element) => {
    element.onclick = async (event) => {
      const enabletypeChecked = document.querySelectorAll('.enabletype:checked')
      if (enabletypeChecked.length === 0) {
        element.checked = true
        window.settings.saveSettings(element.value, element.checked)
        window.alert(await window.i18next.t('preferences.schedule.cantDisableBoth'))
      }
    }
  })

  document.querySelector('#restoreDefaults').onclick = (event) => {
    window.stretchly.restoreDefaults()
  }

  document.querySelectorAll('.about a.file').forEach((item) => {
    item.onclick = (event) => {
      event.preventDefault()
      window.electronApi.openPath(event.target.innerHTML)
    }
  })

  document.querySelector('.version').innerHTML = await window.stretchly.getVersion()

  async function initWorkSchedule (settings) {
    const workHoursToggle = document.querySelector('#workHoursEnabled')
    const workHoursStartInput = document.querySelector('#workHoursStart')
    const workHoursEndInput = document.querySelector('#workHoursEnd')
    const lunchToggle = document.querySelector('#lunchBreakEnabled')
    const lunchRange = document.querySelector('#lunchRange')
    const lunchStartInput = document.querySelector('#lunchBreakStart')
    const lunchEndInput = document.querySelector('#lunchBreakEnd')
    const previewMeta = document.querySelector('#workPreviewMeta')
    const previewSegments = document.querySelector('#workPreviewSegments')
    const validation = document.querySelector('#workTimeValidation')
    const miniBreakEveryInput = document.querySelector('#miniBreakEvery')
    const miniBreakForInput = document.querySelector('#miniBreakFor')

    if (!workHoursToggle || !workHoursStartInput || !workHoursEndInput || !previewSegments) return

    workHoursStartInput.value = settings.workHoursStart || '09:00'
    workHoursEndInput.value = settings.workHoursEnd || '18:00'
    lunchStartInput.value = settings.lunchBreakStart || '12:00'
    lunchEndInput.value = settings.lunchBreakEnd || '13:30'

    const syncInputStates = () => {
      const workDisabled = !workHoursToggle.checked
      workHoursStartInput.disabled = workDisabled
      workHoursEndInput.disabled = workDisabled
      lunchRange.classList.toggle('hidden', !lunchToggle.checked)
      lunchStartInput.disabled = !lunchToggle.checked
      lunchEndInput.disabled = !lunchToggle.checked
    }

    const readState = () => buildWorkSchedulePreview({
      workHoursEnabled: workHoursToggle.checked,
      workStart: workHoursStartInput.value,
      workEnd: workHoursEndInput.value,
      lunchBreakEnabled: lunchToggle.checked,
      lunchStart: lunchStartInput.value,
      lunchEnd: lunchEndInput.value,
      intervalMinutes: Number(miniBreakEveryInput.value),
      breakSeconds: Number(miniBreakForInput.value)
    })

    const setValidation = async (key) => {
      if (!key) {
        validation.textContent = ''
        validation.classList.add('hidden')
        return
      }
      validation.textContent = await window.i18next.t(key)
      validation.classList.remove('hidden')
    }

    async function renderWorkSchedulePreview () {
      const state = readState()
      previewSegments.replaceChildren()
      previewMeta.textContent = ''

      if (!state.valid) {
        const errorKey = state.error === 'lunch-range'
          ? 'preferences.schedule.lunchRangeError'
          : 'preferences.schedule.workRangeError'
        await setValidation(errorKey)
        const error = document.createElement('p')
        error.className = 'work-preview-empty'
        error.textContent = await window.i18next.t(errorKey)
        previewSegments.appendChild(error)
        return state
      }

      await setValidation('')

      if (!state.enabled) {
        const empty = document.createElement('p')
        empty.className = 'work-preview-empty'
        empty.textContent = await window.i18next.t('preferences.schedule.workPreviewEmpty')
        previewSegments.appendChild(empty)
        return state
      }

      previewMeta.textContent = state.breakSeconds >= 60
        ? await window.i18next.t('preferences.schedule.workPreviewCycle', {
          interval: state.intervalMinutes,
          duration: state.breakMinutes
        })
        : await window.i18next.t('preferences.schedule.workPreviewCycleSeconds', {
          interval: state.intervalMinutes,
          duration: state.breakSeconds
        })

      const labels = {
        morning: await window.i18next.t('preferences.schedule.morning'),
        afternoon: await window.i18next.t('preferences.schedule.afternoon'),
        work: await window.i18next.t('preferences.schedule.wholeDay')
      }
      const noBreaksLabel = await window.i18next.t('preferences.schedule.noBreaks')

      state.segments.forEach(segment => {
        const card = document.createElement('div')
        card.className = 'work-preview-segment'

        const head = document.createElement('div')
        head.className = 'work-preview-segment-head'

        const title = document.createElement('span')
        title.className = 'work-preview-segment-title'
        title.textContent = labels[segment.id] || labels.work

        const windowLabel = document.createElement('span')
        windowLabel.className = 'work-preview-segment-window'
        windowLabel.textContent = `${formatMinutes(segment.start)}–${formatMinutes(segment.end)}`

        head.append(title, windowLabel)
        card.appendChild(head)

        if (segment.breaks.length === 0) {
          const empty = document.createElement('p')
          empty.className = 'work-preview-empty'
          empty.textContent = noBreaksLabel
          card.appendChild(empty)
        } else {
          const chips = document.createElement('div')
          chips.className = 'work-break-chips'
          segment.breaks.forEach(item => {
            const chip = document.createElement('span')
            chip.className = 'work-break-chip'
            chip.textContent = formatMinutes(item.start)
            chips.appendChild(chip)
          })
          card.appendChild(chips)
        }

        previewSegments.appendChild(card)
      })

      if (state.segments.length === 0) {
        const empty = document.createElement('p')
        empty.className = 'work-preview-empty'
        empty.textContent = noBreaksLabel
        previewSegments.appendChild(empty)
      }

      if (state.lunch) {
        const lunchNote = document.createElement('p')
        lunchNote.className = 'work-preview-lunch'
        lunchNote.textContent = await window.i18next.t('preferences.schedule.lunchQuiet', {
          start: formatMinutes(state.lunch.start),
          end: formatMinutes(state.lunch.end)
        })
        previewSegments.appendChild(lunchNote)
      }

      return state
    }

    const saveWorkTimeIfValid = async () => {
      await renderWorkSchedulePreview()
      if (!workHoursToggle.checked) return
      if (!isValidTimeRange(workHoursStartInput.value, workHoursEndInput.value)) return
      window.settings.saveSettings('workHoursStart', workHoursStartInput.value)
      window.settings.saveSettings('workHoursEnd', workHoursEndInput.value)
    }

    const saveLunchIfValid = async () => {
      await renderWorkSchedulePreview()
      if (!lunchToggle.checked) return
      if (!isValidTimeRange(lunchStartInput.value, lunchEndInput.value)) return
      window.settings.saveSettings('lunchBreakStart', lunchStartInput.value)
      window.settings.saveSettings('lunchBreakEnd', lunchEndInput.value)
    }

    if (!eventsAttached) {
      workHoursToggle.addEventListener('change', () => {
        syncInputStates()
        renderWorkSchedulePreview()
      })
      lunchToggle.addEventListener('change', () => {
        syncInputStates()
        renderWorkSchedulePreview()
      })
      workHoursStartInput.addEventListener('change', saveWorkTimeIfValid)
      workHoursEndInput.addEventListener('change', saveWorkTimeIfValid)
      lunchStartInput.addEventListener('change', saveLunchIfValid)
      lunchEndInput.addEventListener('change', saveLunchIfValid)
      miniBreakEveryInput.addEventListener('input', renderWorkSchedulePreview)
      miniBreakForInput.addEventListener('input', renderWorkSchedulePreview)
    }

    syncInputStates()
    await renderWorkSchedulePreview()
  }

  function realBreakInterval () {
    const microbreakInterval = document.querySelector('#miniBreakEvery').value * 1
    const breakInterval = document.querySelector('#longBreakEvery').value * 1
    return microbreakInterval * (breakInterval + 1)
  }
}
