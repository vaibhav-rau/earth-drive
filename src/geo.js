// geo.js - Geospatial Math Library

const EARTH_RADIUS = 6378137; // In meters
const INITIAL_RESOLUTION = 2 * Math.PI * EARTH_RADIUS / 256;
const ORIGIN_SHIFT = 2 * Math.PI * EARTH_RADIUS / 2;

/**
 * Converts Lat/Lon coordinates into global Web Mercator meters
 */
export function latLonToMeters(lat, lon) {
  const x = lon * ORIGIN_SHIFT / 180;
  let y = Math.log(Math.tan((90 + lat) * Math.PI / 360)) / (Math.PI / 180);
  y = y * ORIGIN_SHIFT / 180;
  return { x, z: -y }; // Flipped to match Three.js Z axis direction
}

/**
 * Converts global Web Mercator coordinates into tile tracking IDs at a specific zoom level
 */
export function metersToTile(mx, mz, zoom) {
  const ts = 256; // tile size
  const res = INITIAL_RESOLUTION / Math.pow(2, zoom);
  const px = (mx + ORIGIN_SHIFT) / res;
  const py = (-mz + ORIGIN_SHIFT) / res; // invert Z back to standard Y canvas axis
  
  const tx = Math.floor(px / ts);
  const ty = Math.floor(py / ts);
  
  return { tx, ty };
}