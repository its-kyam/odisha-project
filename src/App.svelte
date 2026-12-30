<script>
  import { onMount } from 'svelte'
  import MiniMap from './components/MiniMap.svelte'
  import { OdishaGame } from './game/game.js'
  import { boundary, pointsOfInterest } from './game/world/world.js'

  /** @type {HTMLCanvasElement} */
  let canvas
  /** @type {OdishaGame | undefined} */
  let game = $state()
  let menu = $state('')
  /** @type {{x:number,y:number,latitude:number,longitude:number,nearbyName:string,nearbyRegion:string,nearbyKind:string,discovered:string[],total:number,progress:number,health:number,charms:number,enemiesRemaining:number,combatMessage:string,activeTarget:{type:'person'|'place',name:string}|null,dialogue:{speaker:string,text:string,place:string}|null,zoom:number}} */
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
    zoom: 0.92,
  })
  /** @type {{x:number,y:number}|null} */
  let dragPoint = null
  /** @type {Set<string>} */
  let pressed = new Set()
  const mapPath = boundary.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ') + ' Z'

  const locationDots = pointsOfInterest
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
    if (key === 'escape') {
      if (menu === 'settings') menu = 'pause'
      else menu = menu ? '' : 'pause'
      pressed.clear()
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
    pressed.add(key)
  }

  /** @param {KeyboardEvent} event */
  function onKeyUp(event) {
    pressed.delete(event.key.toLowerCase())
  }

  function clearKeys() {
    pressed.clear()
  }

  function frameInput() {
    /** @param {'up'|'left'|'down'|'right'} direction */
    const read = (direction) => keys[direction].some((key) => pressed.has(key))
    return {
      up: read('up'),
      left: read('left'),
      down: read('down'),
      right: read('right'),
      run: pressed.has('shift'),
      paused: Boolean(menu || gameState.dialogue),
    }
  }

  /** @param {WheelEvent} event */
  function onWheel(event) {
    event.preventDefault()
    const rect = canvas.getBoundingClientRect()
    game?.setZoom(game.camera.zoom * (event.deltaY < 0 ? 1.12 : 0.89), event.clientX - rect.left, event.clientY - rect.top)
  }

  /** @param {PointerEvent} event */
  function onPointerDown(event) {
    if (event.button !== 0) return
    dragPoint = { x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  }

  /** @param {PointerEvent} event */
  function onPointerMove(event) {
    if (!dragPoint) return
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
    const activeGame = new OdishaGame(canvas, (nextState) => {
      gameState = nextState
    })
    game = activeGame
    const resize = () => activeGame.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)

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
    }
  })
</script>

<svelte:head>
  <title>Odisha — Footpaths &amp; Folklore</title>
  <meta name="description" content="A hand-drawn pixel-art journey through Odisha, India." />
</svelte:head>

<main class="app-shell">
  <header class="masthead">
    <a class="brand" href="/" aria-label="Odisha field notes home">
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
      <button class={`icon-button ${menu === 'pause' ? 'active' : ''}`} aria-label={menu ? 'Resume game' : 'Pause game'} onclick={() => (menu = menu ? '' : 'pause')}>
        {#if menu}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 10 4 4 7-8" /></svg>
        {:else}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zm6 0h3v12h-3z" /></svg>
        {/if}
      </button>
      <button class="icon-button" aria-label="Open settings" onclick={() => (menu = menu === 'settings' ? '' : 'settings')}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2h4l.6 2.2 1.7 1 2.2-.7 2 3.5-1.6 1.7v2l1.6 1.6-2 3.6-2.2-.7-1.7 1L12 19H8l-.6-2.2-1.7-1-2.2.7-2-3.6L3.1 11V9L1.5 7.3l2-3.5 2.2.7 1.7-1z" /><circle cx="10" cy="10" r="2.5" /></svg>
      </button>
    </div>
  </header>

  <section class="game-frame" aria-label="Odisha exploration game">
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

    <MiniMap state={gameState} spots={locationDots} path={mapPath} />

    <div class="controls-card">
      <div class="control-set">
        <span class="key-cluster"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span>
        <span class="control-label">MOVE</span>
      </div>
      <div class="control-set"><kbd class="wide-key">SHIFT</kbd><span class="control-label">RUN</span></div>
      <div class="control-set"><kbd class="wide-key">E</kbd><span class="control-label">EXPLORE</span></div>
      <div class="control-set"><kbd class="wide-key">J</kbd><span class="control-label">STAFF</span></div>
      <div class="control-divider"></div>
      <span class="drag-tip"><span class="mouse-glyph" aria-hidden="true"></span> DRAG TO ROAM · SCROLL TO ZOOM</span>
    </div>

    {#if gameState.activeTarget && !menu && !gameState.dialogue}
      <div class="interact-hint"><kbd>E</kbd><span>{gameState.activeTarget.type === 'person' ? 'TALK TO' : 'DISCOVER'} <b>{gameState.activeTarget.name}</b></span></div>
    {/if}

    {#if gameState.combatMessage && !menu}
      <div class="combat-toast" role="status">{gameState.combatMessage}</div>
    {/if}

    {#if gameState.dialogue}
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
