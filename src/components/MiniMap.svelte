<script>
  /** @type {{state:{x:number, y:number, discovered:string[], total:number, progress:number}, spots:{id:string, x:number, y:number}[], path:string}} */
  let { state, spots, path } = $props()
</script>

<div class="map-card">
  <div class="map-card-heading">
    <span>THE FIELD MAP</span>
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
        {#if state.discovered.includes(spot.id)}
          <circle class="mini-place" cx={spot.x} cy={spot.y} r="12" />
        {/if}
      {/each}
    </g>
    <path class="mini-outline" d={path} />
    <circle class="player-halo" cx={state.x} cy={state.y} r="23" />
    <circle class="player-dot" cx={state.x} cy={state.y} r="10" />
  </svg>
  <div class="map-card-footer">
    <span><i class="legend-player"></i> YOU</span>
    <span><i class="legend-place"></i> FOUND</span>
    <span>{state.discovered.length}/{state.total}</span>
  </div>
  <div class="map-progress"><span style={`width:${state.progress}%`}></span></div>
</div>
