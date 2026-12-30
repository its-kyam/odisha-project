<script>
  /** @type {{state:{x:number,y:number,discovered:string[],total:number,progress:number,bossUnlocked:boolean,bossDefeated:boolean,bossX:number,bossY:number},spots:{id:string,name:string,x:number,y:number}[],path:string,onSelect:(placeId:string)=>void}} */
  let { state, spots, path, onSelect } = $props()

  /** @param {KeyboardEvent} event @param {string} placeId */
  function selectPlace(event, placeId) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onSelect(placeId)
  }
</script>

<div class="map-card">
  <div class="map-card-heading">
    <span>EXPLORE THE FIELD MAP</span>
    <span class="map-north">N <b>^</b></span>
  </div>
  <svg class="minimap" viewBox="150 110 1450 1190" role="img" aria-label="Minimap of Odisha showing your position">
    <defs>
      <clipPath id="minimap-land"><path d={path} /></clipPath>
    </defs>
    <path class="mini-land" d={path} />
    <g clip-path="url(#minimap-land)">
      <path class="mini-river" d="M385 570 Q650 500 900 630 T1510 640" />
      <path class="mini-coast" d="M900 945 Q1200 880 1550 940" />
      {#each spots as spot}
        <circle
          class={`mini-place ${state.discovered.includes(spot.id) ? 'mini-place-found' : ''}`}
          cx={spot.x}
          cy={spot.y}
          r="24"
          role="button"
          tabindex="0"
          aria-label={`Explore ${spot.name}`}
          onclick={() => onSelect(spot.id)}
          onkeydown={(event) => selectPlace(event, spot.id)}
        >
          <title>{spot.name}</title>
        </circle>
      {/each}
    </g>
    <path class="mini-outline" d={path} />
    {#if state.bossUnlocked && !state.bossDefeated}
      <g class="mini-boss" aria-label="Forest Warden arena">
        <circle cx={state.bossX} cy={state.bossY} r="31" />
        <path d={`M${state.bossX} ${state.bossY - 18}l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z`} />
      </g>
    {/if}
    <circle class="player-halo" cx={state.x} cy={state.y} r="23" />
    <circle class="player-dot" cx={state.x} cy={state.y} r="10" />
  </svg>
  <div class="map-card-footer">
    <span><i class="legend-player"></i> YOU</span>
    <span><i class="legend-place"></i> PLACES</span>
    <span>{state.discovered.length}/{state.total}</span>
  </div>
  <div class="map-progress"><span style={`width:${state.progress}%`}></span></div>
</div>
