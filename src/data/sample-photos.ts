/**
 * The pictures shown before a customer adds their own (3D views, the designer, collage try-ons).
 * Gifts and still life only — no people. The first one is the main default.
 */
export const SAMPLE_PHOTOS = [
  "/pictures/gftss2.jpeg", // kraft gift box with the H&G tag
  "/pictures/giftsss.jpeg", // maroon box with the H&G ribbon
  "/placeholders/category-gifting.webp", // green gift box and flowers
  "/pictures/hero-blue-gift.jpg", // blue gift with a ribbon
  "/pictures/gftss3.jpeg", // the H&G gift bag
  "/placeholders/gallery-wrap-canvas-1.webp", // a landscape canvas
  "/placeholders/category-kids-zone.webp", // a nursery
  "/placeholders/category-mugs-drinkware.webp", // a mug
];

/** n sample pictures, repeating the list if more are needed */
export const samplePhotos = (n: number) => Array.from({ length: n }, (_, i) => SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length]);
