// The real sky: where the sun, the moon and the bright stars are for a place and a moment, from
// low-precision formulas (good to a fraction of a degree, plenty for a picture). Pure.
//
// Angles are degrees. Right ascension and declination are equatorial; altitude and azimuth are
// what an observer sees (azimuth from north, clockwise).

/** Where the sky is drawn from. Recomp's person lives in Bangalore. */
export const PLACE = { lat: 12.97, lon: 77.59, name: 'Bangalore' };

const rad = Math.PI / 180, deg = 180 / Math.PI;
const norm = (a: number) => ((a % 360) + 360) % 360;
const jd = (t: Date) => t.getTime() / 86400000 + 2440587.5;

/** Local sidereal time in degrees. */
export function lst(t: Date, lon = PLACE.lon) {
  return norm(280.46061837 + 360.98564736629 * (jd(t) - 2451545) + lon);
}

/** Equatorial to horizontal coordinates. */
export function altAz(ra: number, dec: number, t: Date, lat = PLACE.lat, lon = PLACE.lon) {
  const H = norm(lst(t, lon) - ra) * rad, d = dec * rad, p = lat * rad;
  const alt = Math.asin(Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(d) * Math.cos(p));
  return { alt: alt * deg, az: norm(az * deg + 180) };
}

const eps = (n: number) => (23.439 - 0.0000004 * n) * rad;
const toEq = (lambda: number, beta: number, n: number) => {
  const l = lambda * rad, b = beta * rad, e = eps(n);
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: norm(ra * deg), dec: dec * deg };
};

/** The sun's ecliptic longitude and its place in the sky. */
export function sun(t: Date) {
  const n = jd(t) - 2451545;
  const L = norm(280.46 + 0.9856474 * n), g = norm(357.528 + 0.9856003 * n) * rad;
  const lambda = norm(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  return { lambda, ...toEq(lambda, 0, n) };
}

/** The moon's place, and its phase: lit fraction 0 (new) to 1 (full), and whether it is growing. */
export function moon(t: Date) {
  const n = jd(t) - 2451545;
  const L = norm(218.316 + 13.176396 * n), M = norm(134.963 + 13.064993 * n) * rad, F = norm(93.272 + 13.22935 * n) * rad;
  const lambda = norm(L + 6.289 * Math.sin(M)), beta = 5.128 * Math.sin(F);
  const elong = norm(lambda - sun(t).lambda);
  return { lambda, ...toEq(lambda, beta, n), lit: (1 - Math.cos(elong * rad)) / 2, waxing: elong < 180, age: (elong / 360) * 29.53 };
}

export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night';
/** The light outside, from where the sun really is: night below 10 degrees under the horizon,
 *  dawn or dusk from there to 8 degrees up, day above. */
export function skyPhase(t: Date): SkyPhase {
  const s = sun(t), p = altAz(s.ra, s.dec, t);
  if (p.alt < -10) return 'night';
  if (p.alt > 8) return 'day';
  return p.az < 180 ? 'dawn' : 'dusk';
}

/** Today's sunrise and sunset to the nearest few minutes, by stepping the sun's altitude. */
export function sunTimes(t: Date) {
  const day = new Date(t); day.setHours(0, 0, 0, 0);
  let rise: Date | null = null, set: Date | null = null, prev = -90;
  for (let m = 0; m <= 1440; m += 4) {
    const x = new Date(day.getTime() + m * 60000), s = sun(x), a = altAz(s.ra, s.dec, x).alt;
    if (prev < -0.83 && a >= -0.83 && !rise) rise = x;
    if (prev >= -0.83 && a < -0.83 && rise) set = x;
    prev = a;
  }
  return { rise, set };
}
