<script>
  import { presentationSlideUrl } from '../game/presentation-slides.js'

  /** @type {{slide:{id:string,title:string,background:number,art:string,bullets:string[]}}} */
  let { slide } = $props()
  let backgroundUrl = $derived(slide.background ? presentationSlideUrl(slide.background) : '')
  let stoneGradientId = $derived(`location-${slide.id}-stone`)
  let waterGradientId = $derived(`location-${slide.id}-water`)
</script>

<div class="location-slide">
  {#if slide.background}
    <img class="location-slide-photo" src={backgroundUrl} alt="" />
  {/if}
  <div class="location-slide-shade"></div>
  <svg class="location-slide-art" viewBox="0 0 620 560" aria-hidden="true">
    <defs>
      <linearGradient id={stoneGradientId} x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="#e5c887" />
        <stop offset="1" stop-color="#845b43" />
      </linearGradient>
      <linearGradient id={waterGradientId} x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="#8ebcb3" />
        <stop offset="1" stop-color="#397a86" />
      </linearGradient>
    </defs>
    {#if slide.art === 'sun'}
      <circle cx="440" cy="138" r="72" fill="#f4c968" opacity=".9" />
      <path d="M55 455h500v45H55zM105 380h400v75H105zM145 320h320v60H145zM184 238h242v82H184zM228 165h154v73H228z" fill={`url(#${stoneGradientId})`} />
      <path d="M245 165q60-110 120 0" fill="#a9784f" stroke="#f1d598" stroke-width="7" />
      <circle cx="190" cy="455" r="45" fill="none" stroke="#e9c675" stroke-width="13" />
      <circle cx="470" cy="455" r="45" fill="none" stroke="#e9c675" stroke-width="13" />
      <path d="M190 410v90m-45-45h90m235-45v90m-45-45h90" stroke="#e9c675" stroke-width="6" />
    {:else if slide.art === 'lagoon'}
      <path d="M0 390q150-70 300 0t320 0v170H0z" fill={`url(#${waterGradientId})`} />
      <path d="M0 435q130-35 260 0t360 0M0 480q150-32 300 0t320 0" fill="none" stroke="#d8e0c2" stroke-width="8" opacity=".65" />
      <path d="M95 395v-160m0 80-42-39m42 61 45-50m165 98V188m0 96-52-49m52 75 57-66" stroke="#82965d" stroke-width="12" />
      <path d="M380 220q45-54 90 0-45-15-90 0m83 42q38-45 76 0-38-13-76 0" fill="#eee3c5" />
    {:else if slide.art === 'caves'}
      <path d="M30 500 80 250 205 125 294 245 385 115 580 500z" fill={`url(#${stoneGradientId})`} />
      <path d="M117 495v-90q0-58 59-58t59 58v90m87 0v-72q0-49 51-49t51 49v72" fill="#283b38" stroke="#dabd82" stroke-width="9" />
      <path d="M80 250 205 125l89 120 91-130 195 385" fill="none" stroke="#f0dca8" stroke-width="8" opacity=".75" />
      <path d="M135 295h80m101-35h86" stroke="#704f3e" stroke-width="10" />
    {:else if slide.art === 'stupa'}
      <circle cx="460" cy="100" r="54" fill="#f0c66f" opacity=".75" />
      <path d="M120 430h390v64H120zM165 390h300v40H165z" fill="#eee4cb" stroke="#b89d70" stroke-width="7" />
      <path d="M210 390q0-190 105-190t105 190z" fill="#f2e8d2" stroke="#b89d70" stroke-width="8" />
      <path d="M306 200V108m-44 14h88m-73-25h58" stroke="#e5c47b" stroke-width="10" />
      <path d="M20 500h570" stroke="#80936b" stroke-width="18" />
    {:else if slide.art === 'loom'}
      <path d="M100 165h400v330H100z" fill="#593e31" stroke="#e4c97d" stroke-width="12" />
      <path d="M150 190v285m52-285v285m52-285v285m52-285v285m52-285v285m52-285v285m52-285v285" stroke="#d9bd7c" stroke-width="8" />
      <path d="M115 260h370M115 340h370M115 420h370" stroke="#a94d43" stroke-width="38" />
      <path d="m128 260 75 80-75 80 75 80m90-240-75 80 75 80-75 80m170-240-75 80 75 80-75 80" fill="none" stroke="#eed68f" stroke-width="12" />
    {:else if slide.art === 'calendar'}
      <path d="M75 445q230-65 465 0v70H75z" fill="#c4a86d" />
      <circle cx="310" cy="220" r="115" fill="#433c4c" stroke="#edc665" stroke-width="12" />
      <path d="M310 220 310 130m0 90 67 40" stroke="#f4dc9c" stroke-width="13" />
      <path d="M105 410 170 350 235 410M390 410l67-68 67 68" fill="#5f764b" stroke="#e0c577" stroke-width="9" />
      <circle cx="154" cy="180" r="22" fill="#e8c873" />
      <circle cx="476" cy="165" r="15" fill="#f3dfae" />
    {:else}
      <path d="M35 480q100-170 205-45 90-220 188-30 76-136 160 75z" fill="#60794d" />
      <path d="M105 470v-110l86-67 86 67v110m135 0V330l69-54 70 54v140" fill="#a7784d" stroke="#e1c684" stroke-width="9" />
      <path d="M128 360h126m166-6h102" stroke="#704a3b" stroke-width="10" />
      <path d="M160 396v74m290-74v74" stroke="#f1dcaa" stroke-width="10" />
    {/if}
  </svg>
  <div class="location-slide-title">{slide.title}</div>
  <ul class="location-slide-facts">
    {#each slide.bullets as bullet}
      <li>{bullet}</li>
    {/each}
  </ul>
</div>

<style>
  .location-slide {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: #342e36;
  }

  .location-slide-photo, .location-slide-shade, .location-slide-art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .location-slide-photo {
    object-fit: cover;
    object-position: center;
  }

  .location-slide-shade {
    background: linear-gradient(90deg, rgba(20, 19, 25, .36), rgba(20, 19, 25, .06) 72%), linear-gradient(0deg, rgba(19, 17, 23, .38), transparent 55%);
  }

  .location-slide-art {
    inset: 12% 1% 8% auto;
    width: min(53%, 760px);
    height: 80%;
    opacity: .85;
    filter: drop-shadow(0 10px 22px rgba(21, 15, 18, .35));
  }

  .location-slide-title {
    position: absolute;
    top: 4.8%;
    left: 3.75%;
    display: flex;
    width: min(61%, 735px);
    min-height: 13%;
    align-items: center;
    padding: 1.1% 1.2%;
    border-radius: 19px;
    background: rgba(42, 34, 48, .88);
    color: #ffce3d;
    font-family: 'Luckiest Guy', Impact, 'Arial Black', sans-serif;
    font-size: clamp(18px, 3.5vw, 44px);
    line-height: 1.08;
    text-transform: uppercase;
  }

  .location-slide-facts {
    position: absolute;
    right: auto;
    bottom: 3.8%;
    left: 3.75%;
    display: grid;
    width: min(68%, 850px);
    gap: .4em;
    margin: 0;
    padding: 2.2% 2.6% 2.2% 4.4%;
    border-radius: 29px;
    background: rgba(43, 25, 31, .79);
    color: #fff8ed;
    font-family: 'Segoe Print', 'Comic Sans MS', cursive;
    font-size: clamp(12px, 2vw, 25px);
    line-height: 1.2;
  }

  .location-slide-facts li { padding-left: .1em; }

  @media (max-width: 650px) {
    .location-slide-art { inset: 18% 0 36% auto; width: 58%; height: 48%; opacity: .62; }
    .location-slide-title { top: 3%; left: 3%; width: 73%; min-height: 15%; padding: 2%; font-size: clamp(15px, 4.5vw, 25px); }
    .location-slide-facts { bottom: 3%; left: 3%; width: 83%; gap: .25em; padding: 3% 3% 3% 7%; border-radius: 18px; font-size: clamp(11px, 2.7vw, 17px); }
  }
</style>
