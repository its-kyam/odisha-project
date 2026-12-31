import slide01 from '../assets/presentation-slides/slide-01.png'
import slide02 from '../assets/presentation-slides/slide-02.png'
import slide03 from '../assets/presentation-slides/slide-03.png'
import slide04 from '../assets/presentation-slides/slide-04.png'
import slide05 from '../assets/presentation-slides/slide-05.png'
import slide06 from '../assets/presentation-slides/slide-06.png'
import slide07 from '../assets/presentation-slides/slide-07.png'
import slide08 from '../assets/presentation-slides/slide-08.png'

const slideUrls = [slide01, slide02, slide03, slide04, slide05, slide06, slide07, slide08]
/** @type {HTMLImageElement[]} */
const preloadImages = []
let preloadStarted = false

export function preloadPresentationSlides() {
  if (preloadStarted) return
  preloadStarted = true
  for (const src of slideUrls) {
    const image = new Image()
    image.src = src
    preloadImages.push(image)
  }
}

/** @param {number} slideNumber */
export function presentationSlideUrl(slideNumber) {
  const src = slideUrls[slideNumber - 1]
  if (!src) throw new Error(`Unknown presentation slide image: ${slideNumber}`)
  return src
}
