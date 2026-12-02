const toRad = (d) => d * Math.PI / 180;
const toDeg = (r) => r * 180 / Math.PI;

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

export function calculateQibla(lat, lng) {
  const dLng = toRad(KAABA_LNG - lng);
  const lat1 = toRad(lat);
  const lat2 = toRad(KAABA_LAT);
  const x = Math.sin(dLng) * Math.cos(lat2);
  const y = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const bearing = toDeg(Math.atan2(x, y));
  return (bearing + 360) % 360;
}

export { KAABA_LAT, KAABA_LNG };

/** Great-circle distance from a point to the Kaaba in kilometres (haversine). */
export function distanceToKaaba(lat, lng) {
  const R = 6371.0088;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

const CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const CARDINAL_NAMES = {
  N: 'North', NNE: 'North-northeast', NE: 'Northeast', ENE: 'East-northeast',
  E: 'East', ESE: 'East-southeast', SE: 'Southeast', SSE: 'South-southeast',
  S: 'South', SSW: 'South-southwest', SW: 'Southwest', WSW: 'West-southwest',
  W: 'West', WNW: 'West-northwest', NW: 'Northwest', NNW: 'North-northwest',
};

/** 16-point compass abbreviation and full name for a bearing in degrees. */
export function cardinalFor(bearing) {
  const idx = Math.round((((bearing % 360) + 360) % 360) / 22.5) % 16;
  const short = CARDINALS[idx];
  return { short, name: CARDINAL_NAMES[short] };
}
