// Store scroll global tanpa React state — dibaca di useFrame agar tidak re-render.
export const flight = {
  /** 0..1 progres scroll seluruh halaman */
  progress: 0,
  /** 0..1 progres saat .closing mulai di atas viewport */
  closingAt: 0.949,
  /** sudah berapa piksel di-scroll */
  y: 0,
  /** viewport */
  vh: 1,
};
