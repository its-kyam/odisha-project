<script>
  import { onMount } from 'svelte'
  import { fade } from 'svelte/transition'
  import MiniMap from './components/MiniMap.svelte'
  import { DiscoveryAudio } from './game/discovery-audio.js'
  import { OdishaGame } from './game/game.js'
  import { presentationSlideUrl, preloadPresentationSlides } from './game/presentation-slides.js'
  import { boundary, pointsOfInterest } from './game/world/world.js'
  import { ARCHITECTURAL_SLIDES } from './game/world/education.js'
  import LocationSlide from './components/LocationSlide.svelte'

  /** @type {HTMLCanvasElement} */
  let canvas
  /** @type {OdishaGame | undefined} */
  let game = $state()
  let activeSlide = $state(/** @type {{number:number,title:string,source:string,architecture?:typeof ARCHITECTURAL_SLIDES[number]}|null} */ (null))
  let soundEnabled = $state(true)
  /** @type {DiscoveryAudio | undefined} */
  let discoveryAudio
  let menu = $state('')
  let touchControlsVisible = $state(false)
  let touchMovement = $state({ up: false, down: false, left: false, right: false })
  let joystickPosition = $state({ x: 0, y: 0 })
  /** @type {number|null} */
  let joystickPointerId = null
  /** @type {{x:number,y:number,latitude:number,longitude:number,nearbyName:string,nearbyRegion:string,nearbyKind:string,discovered:string[],total:number,progress:number,health:number,charms:number,enemiesRemaining:number,combatMessage:string,activeTarget:{type:'person'|'place'|'boss',name:string}|null,dialogue:{speaker:string,text:string,place:string,slide?:number}|null,quiz:{index:number,total:number,prompt:string,choices:string[]}|null,weaponName:string,bossUnlocked:boolean,bossDefeated:boolean,bossHealth:number,bossMaxHealth:number,bossX:number,bossY:number,zoom:number,guideSpawned:boolean,guidedTour:boolean}} */
  let gameState = $state({
    x: 0,
    y: 0,
    latitude: 20.30,
    longitude: 85.68,
    nearbyName: 'Bhubaneswar',
    nearbyRegion: 'Coastal Plains',
    nearbyKind: 'Capital',
    discovered: [],
    total: pointsOfInterest.length,
    progress: 0,
    health: 3,
    charms: 0,
    enemiesRemaining: 5,
    combatMessage: '',
    activeTarget: null,
    dialogue: null,
    quiz: null,
    weaponName: 'Bamboo Staff',
    bossUnlocked: false,
    bossDefeated: false,
    bossHealth: 0,
    bossMaxHealth: 0,
    bossX: 0,
    bossY: 0,
    zoom: 0.92,
    guideSpawned: false,
    guidedTour: false,
  })
  /** @type {{x:number,y:number}|null} */
  let dragPoint = null
  /** @type {Set<string>} */
  let pressed = new Set()
  const mapPath = boundary.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ') + ' Z'

  const locationDots = pointsOfInterest
  const baseUrl = import.meta.env.BASE_URL
  const presentationTitles = [
    'Traditions of Odisha',
    'Introduction',
    'Festivals',
    'Dance and Music',
    'Art and Handlooms',
    'Food and Daily Customs',
    'Sacred Months',
    'Lingaraj Temple',
    'Jagannath Temple',
    'Konark Sun Temple',
    'Udayagiri & Khandagiri Caves',
    'Thank You',
  ]
  /** @type {Record<'up'|'left'|'down'|'right', string[]>} */
  const keys = {
    up: ['w', 'arrowup'],
    left: ['a', 'arrowleft'],
    down: ['s', 'arrowdown'],
    right: ['d', 'arrowright'],
  }

  /** @param {KeyboardEvent} event */
  function onKeyDown(event) {
    const key = event.key.toLowerCase()
    if (['arrowup', 'arrowleft', 'arrowdown', 'arrowright', ' '].includes(key)) event.preventDefault()
    if (key === 'escape') pressed.clear()
    if (gameState.guidedTour) {
      if (key === 'escape') {
        game?.cancelGuidedTour()
        activeSlide = null
        menu = 'pause'
        return
      }
      if (activeSlide && key === 'enter' && !event.repeat) continueGuidedTour()
      return
    }
    if (key === 'e' && event.ctrlKey) {
      event.preventDefault()
      if (!event.repeat) game?.activateGuide()
      return
    }
    if (key === 'escape') {
      if (activeSlide) {
        closePresentation()
        return
      }
      if (gameState.quiz) {
        game?.closeQuiz()
        return
      }
      if (menu === 'settings') menu = 'pause'
      else menu = menu ? '' : 'pause'
      return
    }
    if (activeSlide) {
      if (key === 'arrowright' || key === ' ' || key === 'e') {
        if (!event.repeat) stepPresentation(1)
      } else if (key === 'arrowleft' && !event.repeat) {
        stepPresentation(-1)
      }
      return
    }
    if (gameState.quiz) {
      if (['1', '2', '3'].includes(key) && !event.repeat) game?.answerQuiz(Number(key) - 1)
      return
    }
    if (key === 'e' || key === ' ') {
      if (event.repeat || menu) return
      if (gameState.dialogue) game?.dismissDialogue()
      else game?.interact()
      return
    }
    if (key === 'j') {
      if (!event.repeat && !menu && !gameState.dialogue) game?.attack()
      return
    }
    if (key === 'q') {
      if (!event.repeat && !menu && !gameState.dialogue) game?.cycleWeapon()
      return
    }
    pressed.add(key)
  }

  /** @param {KeyboardEvent} event */
  function onKeyUp(event) {
    pressed.delete(event.key.toLowerCase())
  }

  function clearKeys() {
    pressed.clear()
    touchMovement = { up: false, down: false, left: false, right: false }
    joystickPosition = { x: 0, y: 0 }
    joystickPointerId = null
  }

  /** @param {PointerEvent & {currentTarget: HTMLButtonElement}} event */
  function moveJoystick(event) {
    if (event.pointerId !== joystickPointerId) return
    const rect = event.currentTarget.getBoundingClientRect()
    const maxDistance = (rect.width - 48) / 2
    const deltaX = event.clientX - (rect.left + rect.width / 2)
    const deltaY = event.clientY - (rect.top + rect.height / 2)
    const distance = Math.hypot(deltaX, deltaY)
    const scale = distance > maxDistance ? maxDistance / distance : 1
    const x = deltaX * scale
    const y = deltaY * scale
    joystickPosition = { x, y }
    const magnitude = Math.hypot(x, y)
    touchMovement = magnitude < 9
      ? { up: false, down: false, left: false, right: false }
      : {
          up: y / magnitude < -0.35,
          down: y / magnitude > 0.35,
          left: x / magnitude < -0.35,
          right: x / magnitude > 0.35,
        }
  }

  /** @param {PointerEvent & {currentTarget: HTMLButtonElement}} event */
  function startJoystick(event) {
    event.preventDefault()
    joystickPointerId = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    moveJoystick(event)
  }

  /** @param {PointerEvent} event */
  function stopJoystick(event) {
    if (event.pointerId !== joystickPointerId) return
    joystickPointerId = null
    joystickPosition = { x: 0, y: 0 }
    touchMovement = { up: false, down: false, left: false, right: false }
  }

  function touchInteract() {
    if (menu || activeSlide || gameState.quiz || gameState.guidedTour) return
    if (gameState.dialogue) game?.dismissDialogue()
    else game?.interact()
  }

  function touchCycleWeapon() {
    if (menu || activeSlide || gameState.dialogue || gameState.quiz || gameState.guidedTour) return
    game?.cycleWeapon()
  }

  function touchAttack() {
    if (menu || activeSlide || gameState.dialogue || gameState.quiz || gameState.guidedTour) return
    game?.attack()
  }

  function frameInput() {
    /** @param {'up'|'left'|'down'|'right'} direction */
    const read = (direction) => keys[direction].some((key) => pressed.has(key))
    return {
      up: read('up') || touchMovement.up,
      left: read('left') || touchMovement.left,
      down: read('down') || touchMovement.down,
      right: read('right') || touchMovement.right,
      run: pressed.has('shift'),
      paused: Boolean(menu || gameState.dialogue || gameState.quiz || activeSlide),
    }
  }

  /** @param {number} slideNumber @param {string} source */
  function showPresentationSlide(slideNumber, source) {
    const title = presentationTitles[slideNumber - 1]
    if (!title) throw new Error(`Unknown presentation slide: ${slideNumber}`)
    const architecture = ARCHITECTURAL_SLIDES.find((slide) => slide.number === slideNumber)
    activeSlide = { number: slideNumber, title, source, ...(architecture ? { architecture } : {}) }
    menu = ''
    discoveryAudio?.play()
  }

  /** @param {number} slideNumber @param {string} source */
  function showArchitectureSlide(slideNumber, source) {
    const architecture = ARCHITECTURAL_SLIDES.find((slide) => slide.number === slideNumber)
    if (!architecture) throw new Error(`Unknown architecture slide: ${slideNumber}`)
    activeSlide = { number: slideNumber, title: architecture.title, source, architecture }
    menu = ''
    discoveryAudio?.play()
  }

  /** @param {string} placeId */
  function openPlaceSlide(placeId) {
    if (gameState.guidedTour) return
    const place = locationDots.find((spot) => spot.id === placeId)
    if (!place) return
    if (gameState.dialogue) game?.dismissDialogue()
    game?.discoverPlace(placeId)
    showPresentationSlide(place.presentationSlide, place.name)
  }

  function closePresentation() {
    if (gameState.guidedTour) return
    activeSlide = null
    if (gameState.dialogue) game?.dismissDialogue()
  }

  /** @param {number} offset */
  function stepPresentation(offset) {
    if (!activeSlide || gameState.guidedTour) return
    const total = presentationTitles.length
    const nextNumber = (activeSlide.number - 1 + offset + total) % total + 1
    showPresentationSlide(nextNumber, activeSlide.source)
  }

  function toggleSound() {
    soundEnabled = !soundEnabled
    discoveryAudio?.setEnabled(soundEnabled)
    if (soundEnabled) void discoveryAudio?.resume()
  }

  function guideTouchAction() {
    if (!game || gameState.guidedTour) return
    if (!gameState.guideSpawned) {
      game.activateGuide()
    } else if (gameState.activeTarget?.type === 'person' && gameState.activeTarget.name === game.guideNpc?.name) {
      game.interact()
    }
  }

  function continueGuidedTour() {
    if (!gameState.guidedTour || !activeSlide) return
    activeSlide = null
    game?.continueGuidedTour()
  }

  function resumeAudio() {
    void discoveryAudio?.resume()
  }

  /** @param {WheelEvent} event */
  function onWheel(event) {
    if (gameState.guidedTour) return
    event.preventDefault()
    const rect = canvas.getBoundingClientRect()
    game?.setZoom(game.camera.zoom * (event.deltaY < 0 ? 1.12 : 0.89), event.clientX - rect.left, event.clientY - rect.top)
  }

  /** @param {PointerEvent} event */
  function onPointerDown(event) {
    if (gameState.guidedTour) return
    if (event.button !== 0) return
    dragPoint = { x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  }

  /** @param {PointerEvent} event */
  function onPointerMove(event) {
    if (!dragPoint || gameState.guidedTour) return
    const dx = event.clientX - dragPoint.x
    const dy = event.clientY - dragPoint.y
    if (Math.abs(dx) + Math.abs(dy) > 2) game?.panBy(dx, dy)
    dragPoint = { x: event.clientX, y: event.clientY }
  }

  function onPointerUp() {
    dragPoint = null
  }

  /** @param {'labels'|'calmMotion'} name @param {boolean} value */
  function setOption(name, value) {
    if (game) game.settings[name] = value
  }

  onMount(() => {
    touchControlsVisible = navigator.maxTouchPoints > 0 || window.matchMedia('(any-pointer: coarse)').matches
    preloadPresentationSlides()
    discoveryAudio = new DiscoveryAudio()
    discoveryAudio.startMusic()
    const activeGame = new OdishaGame(canvas, (nextState) => {
      gameState = nextState
      if (nextState.dialogue?.architectureSlide) {
        showArchitectureSlide(nextState.dialogue.architectureSlide, nextState.dialogue.speaker)
        activeGame.dismissDialogue()
      } else if (nextState.dialogue?.slide) {
        showPresentationSlide(nextState.dialogue.slide, nextState.dialogue.speaker)
        activeGame.dismissDialogue()
      }
    })
    game = activeGame
    const resize = () => activeGame.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    window.addEventListener('pointerdown', resumeAudio, { once: true })
    window.addEventListener('keydown', resumeAudio, { once: true })

    let animationFrame = 0
    let previous = performance.now()
    /** @param {number} now */
    const tick = (now) => {
      activeGame.update((now - previous) / 1000, frameInput())
      previous = now
      animationFrame = requestAnimationFrame(tick)
    }
    animationFrame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(animationFrame)
      observer.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
      window.removeEventListener('pointerdown', resumeAudio)
      window.removeEventListener('keydown', resumeAudio)
      discoveryAudio?.dispose()
    }
  })
</script>

<svelte:head>
  <title>Odisha — Footpaths &amp; Folklore</title>
  <meta name="description" content="A hand-drawn pixel-art journey through Odisha, India." />
</svelte:head>

<main class="app-shell">
  <header class="masthead">
    <a class="brand" href={baseUrl} aria-label="Odisha field notes home">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" role="presentation">
          <circle cx="20" cy="20" r="14" />
          <circle cx="20" cy="20" r="3" />
          <path d="M20 4v6m0 20v6M4 20h6m20 0h6M9 9l5 5m12 12 5 5m0-22-5 5M14 26l-5 5" />
        </svg>
      </span>
      <span class="brand-copy">
        <strong>ODISHA</strong>
        <span>FOOTPATHS &amp; FOLKLORE</span>
      </span>
    </a>

    <div class="masthead-note"><span class="live-dot"></span> FIELD JOURNAL · COAST TO GHATS</div>
    <div class="masthead-actions">
      <div class="progress-pill" aria-label={`${gameState.discovered.length} of ${gameState.total} places discovered`}>
        <span class="progress-glyph" aria-hidden="true">
          <svg viewBox="0 0 16 18"><path d="M8 16s6-6.1 6-10A6 6 0 0 0 2 6c0 3.9 6 10 6 10Z" /><circle cx="8" cy="6" r="2" /></svg>
        </span>
        <span>{String(gameState.discovered.length).padStart(2, '0')} <small>/ {gameState.total} PLACES</small></span>
      </div>
      <div class="trail-kit" aria-label={`${gameState.health} hearts and ${gameState.charms} trail charms`}>
        <span class="health-pips" aria-label={`${gameState.health} health`}>
          {#each [0, 1, 2] as heart}
            <svg class={heart < gameState.health ? 'heart-lit' : 'heart-dim'} viewBox="0 0 16 15" aria-hidden="true"><path d="M2 2h4v2h4V2h4v6h-2v2h-2v2H8v2H6v-2H4v-2H2z" /></svg>
          {/each}
        </span>
        <span class="kit-divider"></span>
        <span class="charm-count">
          <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 14C3 7 7 3 15 2c0 8-4 12-11 12Zm1 2 8-9M6 11 5 7m4 1-3 0m5-2 1 4" /></svg>
          {gameState.charms}
        </span>
      </div>
      <button class={`icon-button ${soundEnabled ? 'active' : ''}`} aria-label={soundEnabled ? 'Turn sound off' : 'Turn sound on'} aria-pressed={soundEnabled} onclick={toggleSound}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 8v4h3l4 3V5L6 8H3z" />
          {#if soundEnabled}
            <path d="M13 7a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" />
          {:else}
            <path d="m13 8 4 4m0-4-4 4" />
          {/if}
        </svg>
      </button>
      <button class={`icon-button ${menu === 'pause' ? 'active' : ''}`} aria-label={menu ? 'Resume game' : 'Pause game'} disabled={gameState.guidedTour} onclick={() => (menu = menu ? '' : 'pause')}>
        {#if menu}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 10 4 4 7-8" /></svg>
        {:else}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zm6 0h3v12h-3z" /></svg>
        {/if}
      </button>
      <button class="icon-button" aria-label="Open settings" disabled={gameState.guidedTour} onclick={() => (menu = menu === 'settings' ? '' : 'settings')}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2h4l.6 2.2 1.7 1 2.2-.7 2 3.5-1.6 1.7v2l1.6 1.6-2 3.6-2.2-.7-1.7 1L12 19H8l-.6-2.2-1.7-1-2.2.7-2-3.6L3.1 11V9L1.5 7.3l2-3.5 2.2.7 1.7-1z" /><circle cx="10" cy="10" r="2.5" /></svg>
      </button>
    </div>
  </header>

  <section class={touchControlsVisible ? 'game-frame touch-enabled' : 'game-frame'} aria-label="Odisha exploration game">
    <canvas
      bind:this={canvas}
      class="world-canvas"
      aria-label="Explore the map using WASD or the arrow keys. Hold Shift to run."
      onwheel={onWheel}
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onlostpointercapture={onPointerUp}
    ></canvas>
    <div class="canvas-vignette" aria-hidden="true"></div>

    <div class="location-card">
      <div class="eyebrow"><span class="location-dash"></span> YOU ARE WANDERING</div>
      <h1>{gameState.nearbyName}</h1>
      <div class="location-meta"><span>{gameState.nearbyRegion}</span><i></i><span>{gameState.nearbyKind}</span></div>
    </div>

    <MiniMap state={gameState} spots={locationDots} path={mapPath} onSelect={openPlaceSlide} />

    {#if !gameState.guidedTour}
      <button class="guide-touch-control" aria-label={gameState.guideSpawned ? 'Interact with the guide when nearby' : 'Summon the guide'} onclick={guideTouchAction}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0M18 5v5m-2.5-2.5h5" /></svg>
        <span>GUIDE</span>
      </button>
    {/if}

    {#if touchControlsVisible && !gameState.guidedTour && !activeSlide && !menu && !gameState.quiz}
      <div class="touch-controls" aria-label="Touch controls">
        <button
          type="button"
          class="touch-joystick"
          aria-label="Movement joystick. Drag to move."
          onpointerdown={startJoystick}
          onpointermove={moveJoystick}
          onpointerup={stopJoystick}
          onpointercancel={stopJoystick}
          onlostpointercapture={stopJoystick}
        >
          <span class="joystick-thumb" style={`--stick-x:${joystickPosition.x}px;--stick-y:${joystickPosition.y}px`}></span>
        </button>
        <div class="touch-action-buttons" aria-label="Actions">
          <button type="button" onclick={touchInteract}><strong>E</strong><span>EXPLORE</span></button>
          <button type="button" onclick={touchCycleWeapon}><strong>Q</strong><span>WEAPON</span></button>
          <button type="button" onclick={touchAttack}><strong>J</strong><span>HIT</span></button>
        </div>
      </div>
    {/if}

    <div class="controls-card">
      <div class="control-set">
        <span class="key-cluster"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span>
        <span class="control-label">MOVE</span>
      </div>
      <div class="control-set"><kbd class="wide-key">SHIFT</kbd><span class="control-label">RUN</span></div>
      <div class="control-set"><kbd class="wide-key">E</kbd><span class="control-label">EXPLORE</span></div>
      <div class="control-set"><kbd class="wide-key">J</kbd><span class="control-label">STRIKE</span></div>
      <div class="control-set"><kbd class="wide-key">Q</kbd><span class="control-label">WEAPON</span></div>
      <div class="control-divider"></div>
      <span class="drag-tip"><span class="mouse-glyph" aria-hidden="true"></span> DRAG TO ROAM · SCROLL TO ZOOM</span>
    </div>

    <div class="weapon-card" aria-live="polite">
      <span>IN HAND</span><strong>{gameState.weaponName}</strong><kbd>Q</kbd>
    </div>

    {#if gameState.bossUnlocked && !gameState.bossDefeated}
      <div class="boss-banner" aria-label={`Forest Warden health ${gameState.bossHealth} of ${gameState.bossMaxHealth}`}>
        <div><strong>FOREST WARDEN</strong><span>{gameState.bossHealth}/{gameState.bossMaxHealth}</span></div>
        <div class="boss-health-track"><span style={`width:${(gameState.bossHealth / gameState.bossMaxHealth) * 100}%`}></span></div>
      </div>
    {/if}

    {#if gameState.activeTarget && !menu && !gameState.dialogue}
      <div class="interact-hint">
        <kbd>{gameState.activeTarget.type === 'boss' ? 'J' : 'E'}</kbd>
        <span>{gameState.activeTarget.type === 'person' ? 'TALK TO' : gameState.activeTarget.type === 'boss' ? 'FIGHT' : 'DISCOVER'} <b>{gameState.activeTarget.name}</b></span>
      </div>
    {/if}

    {#if gameState.combatMessage && !menu}
      <div class="combat-toast" role="status">{gameState.combatMessage}</div>
    {/if}

    {#if gameState.dialogue && !activeSlide}
      <section class="dialogue-card" aria-live="polite">
        <div class="dialogue-heading">
          <span class="dialogue-seal" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3 14 9 21 7l-4 5 5 4-7-.5L12 22 10 15l-7 2 4-5-4-4 7 1z" /></svg>
          </span>
          <span><strong>{gameState.dialogue.speaker}</strong><small>{gameState.dialogue.place}</small></span>
          <button aria-label="Close dialogue" onclick={() => game?.dismissDialogue()}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" /></svg></button>
        </div>
        <p>{gameState.dialogue.text}</p>
        <button class="dialogue-continue" onclick={() => game?.dismissDialogue()}><kbd>E</kbd> OR CLICK TO CONTINUE</button>
      </section>
    {/if}

    {#if gameState.quiz}
      <div class="quiz-backdrop">
        <dialog open class="quiz-card" aria-modal="true" aria-labelledby="quiz-title">
          <div class="quiz-kicker"><span>THE TRAIL QUIZ</span><span>{gameState.quiz.index + 1} / {gameState.quiz.total}</span></div>
          <h2 id="quiz-title">{gameState.quiz.prompt}</h2>
          <div class="quiz-choices">
            {#each gameState.quiz.choices as choice, index}
              <button onclick={() => game?.answerQuiz(index)}><kbd>{index + 1}</kbd>{choice}</button>
            {/each}
          </div>
          <div class="quiz-footer">
            <span>Answer all four to open the western grove.</span>
            <button onclick={() => game?.closeQuiz()}>LEAVE QUIZ</button>
          </div>
        </dialog>
      </div>
    {/if}

    {#if activeSlide}
      <div class="presentation-backdrop" role="presentation">
        <dialog open class="presentation-dialog" aria-modal="true" aria-labelledby="presentation-title">
          <div class="presentation-content">
            <div class="presentation-preview">
              {#key activeSlide.number}
                {#if activeSlide.architecture}
                  <LocationSlide slide={activeSlide.architecture} />
                {:else if activeSlide.number === 12}
                  <div class="presentation-thank-you">
                    <strong>Thank You</strong>
                    <span>Jai Jagannath!</span>
                  </div>
                {:else}
                  <img
                    class="presentation-slide"
                    transition:fade={{ duration: 420 }}
                    src={presentationSlideUrl(activeSlide.number)}
                    alt={`Slide ${activeSlide.number}: ${activeSlide.title}`}
                  />
                {/if}
              {/key}
            </div>
            <div class="presentation-heading">
              <span>
                <strong id="presentation-title">{activeSlide.title}</strong>
                <small>
                  FROM {activeSlide.source} ·
                  {#if activeSlide.architecture && activeSlide.number > 11}
                    ARCHITECTURAL STORY
                  {:else}
                    SLIDE {activeSlide.number} OF 12
                  {/if}
                </small>
              </span>
              {#if !gameState.guidedTour}
                <button class="presentation-close" aria-label="Close presentation" onclick={closePresentation}>×</button>
              {/if}
            </div>
            <nav class="presentation-controls" aria-label="Presentation controls">
              {#if gameState.guidedTour}
                <span>PRESS ENTER TO CONTINUE</span>
                <button class="slide-step tour-continue" onclick={continueGuidedTour}>CONTINUE →</button>
              {:else if activeSlide.architecture && activeSlide.number > 11}
                <span>ARCHITECTURAL STORY CARD</span>
                <a class="presentation-open" href={`${baseUrl}Traditions_of_Odisha_Temples.pptx`} target="_blank" rel="noreferrer">OPEN DECK ↗</a>
              {:else}
                <button class="slide-step" onclick={() => stepPresentation(-1)}>← PREVIOUS</button>
                <span>{activeSlide.number} / {presentationTitles.length}</span>
                <a class="presentation-open" href={`${baseUrl}Traditions_of_Odisha_Temples.pptx`} target="_blank" rel="noreferrer">OPEN DECK ↗</a>
                <button class="slide-step" onclick={() => stepPresentation(1)}>NEXT →</button>
              {/if}
            </nav>
          </div>
        </dialog>
      </div>
    {/if}

    {#if menu}
      <div class="menu-backdrop">
        <section class="menu-card" aria-label={menu === 'settings' ? 'Settings' : 'Pause menu'}>
          <div class="menu-kicker"><span class="menu-rule"></span> THE JOURNEY PAUSES</div>
          {#if menu === 'settings'}
            <h2>Field settings</h2>
            <p class="menu-intro">Make the trail feel right for you.</p>
            <label class="setting-row">
              <span><strong>Map labels</strong><small>Show nearby place and people names</small></span>
              <input type="checkbox" checked={game?.settings.labels} onchange={(event) => setOption('labels', event.currentTarget.checked)} />
            </label>
            <label class="setting-row">
              <span><strong>Reduce motion</strong><small>Keep character idle animation still</small></span>
              <input type="checkbox" checked={game?.settings.calmMotion} onchange={(event) => setOption('calmMotion', event.currentTarget.checked)} />
            </label>
            <label class="zoom-setting">
              <span><strong>Map scale</strong><small>{Math.round(gameState.zoom * 100)}%</small></span>
              <input type="range" min="0.5" max="1.55" step="0.05" value={gameState.zoom} oninput={(event) => game?.setZoom(Number(event.currentTarget.value))} />
            </label>
            <button class="primary-button" onclick={() => (menu = 'pause')}>BACK TO PAUSE MENU <span>+</span></button>
          {:else}
            <h2>Take a breath.</h2>
            <p class="menu-intro">The trail will wait right here.</p>
            <div class="pause-summary">
              <span class="pause-pin" aria-hidden="true"><svg viewBox="0 0 18 20"><path d="M9 18s6-6.5 6-11A6 6 0 0 0 3 7c0 4.5 6 11 6 11Z" /><circle cx="9" cy="7" r="2" /></svg></span>
              <span><small>LAST NOTED NEAR</small><strong>{gameState.nearbyName}, Odisha</strong></span>
            </div>
            <button class="primary-button" onclick={() => (menu = '')}>RETURN TO THE TRAIL <span>+</span></button>
            <button class="secondary-button" onclick={() => (menu = 'settings')}>FIELD SETTINGS <span>+</span></button>
          {/if}
          <div class="menu-footnote">NO TIMER · TAKE YOUR TIME</div>
        </section>
      </div>
    {/if}

    <div class="coordinate-stamp"><span>ODISHA, IN</span><span>{gameState.latitude.toFixed(2)} N / {gameState.longitude.toFixed(2)} E</span></div>
  </section>

  <footer class="bottom-bar">
    <div class="travel-progress">
      <span class="progress-caption">A WALK ACROSS ODISHA</span>
      <div class="progress-track"><span style={`width:${gameState.progress}%`}></span></div>
      <span class="progress-count">{gameState.discovered.length} <small>OF {gameState.total} FOUND</small></span>
    </div>
    <div class="footer-place"><span class="footer-sun" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M8 1v14M1 8h14M3 3l10 10M13 3 3 13" /></svg></span><span>TAKE THE LONG WAY HOME</span></div>
    <a class="attribution" href="https://projects.datameet.org/maps/states/" target="_blank" rel="noreferrer">MAP OUTLINE · DATAMEET INDIA</a>
  </footer>
</main>
