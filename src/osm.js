import { latLonToMeters } from "./geo";

/**
 * Fetches real-world roads AND building footprints from OpenStreetMap Overpass API
 * Uses a robust endpoint rotation system to handle public server timeouts.
 * @param {number} lat Center latitude
 * @param {number} lon Center longitude
 * @param {number} radius Bounding radius in meters
 */
export async function getRoads(lat, lon, radius = 1000) {
  // Convert radius in meters to approximate latitude/longitude degrees
  const deltaLat = radius / 111320;
  const deltaLon = radius / (111320 * Math.cos((lat * Math.PI) / 180));

  const minLat = lat - deltaLat;
  const minLon = lon - deltaLon;
  const maxLat = lat + deltaLat;
  const maxLon = lon + deltaLon;

  const bbox = `${minLat},${minLon},${maxLat},${maxLon}`;

  // OPTIMIZED QUERY: 'out geom' is faster and lighter on the server than 'out body geom'
  const query = `
    [out:json][timeout:30];
    (
      way["highway"](${bbox});
      way["building"](${bbox});
      relation["building"](${bbox});
    );
    out geom;
  `;

  // List of alternative public Overpass server mirrors to cycle through if one fails
  const endpoints = [
    `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
    `https://overpass.kumi.systems/api/interpreter?data=${encodeURIComponent(query)}`,
    `https://overpass.openstreetmap.ru/api/interpreter?data=${encodeURIComponent(query)}`,
    `https://overpass.nchc.org.tw/api/interpreter?data=${encodeURIComponent(query)}`
  ];

  let response = null;
  let errorLog = "";

  // Try each server mirror successively until one returns successfully
  for (const url of endpoints) {
    try {
      console.log(`Attempting to fetch structural data from: ${new URL(url).hostname}`);
      response = await fetch(url);
      if (response.ok) break; // Success! Break out of the mirror loop
    } catch (err) {
      errorLog += `${new URL(url).hostname}: ${err.message}. `;
    }
  }

  // If all servers failed or timed out, throw an explicit actionable error
  if (!response || !response.ok) {
    throw new Error(`All Overpass API mirrors timed out or failed. Details: ${errorLog}`);
  }

  try {
    const data = await response.json();

    const roads = [];
    const buildings = [];

    if (!data.elements) return { roads, buildings };

    data.elements.forEach((element) => {
      // --- Process Real Roads ---
      if (element.tags && element.tags.highway) {
        if (element.geometry) {
          const coords = element.geometry.map((pt) => ({ lat: pt.lat, lon: pt.lon }));
          roads.push({
            type: element.tags.highway,
            geometry: coords,
          });
        }
      }

      // --- Process Real Buildings ---
      if (element.tags && element.tags.building) {
        let coords = [];

        if (element.type === "way" && element.geometry) {
          coords = element.geometry.map((pt) => ({ lat: pt.lat, lon: pt.lon }));
        } else if (element.type === "relation" && element.members) {
          // Handle complex multi-polygon buildings
          const outerBoundary = element.members.find((m) => m.role === "outer");
          if (outerBoundary && outerBoundary.geometry) {
            coords = outerBoundary.geometry.map((pt) => ({ lat: pt.lat, lon: pt.lon }));
          }
        }

        if (coords.length >= 3) {
          // Determine realistic height based on OSM data tags
          let height = 10; // Default fallback height (~3 stories)
          if (element.tags.height) {
            height = parseFloat(element.tags.height);
          } else if (element.tags["building:levels"]) {
            // Estimate height based on levels (approx 3.5 meters per floor)
            height = parseFloat(element.tags["building:levels"]) * 3.5;
          }

          buildings.push({
  height: isNaN(height) ? 10 : height,
  roofShape: element.tags["roof:shape"] || (Math.random() > 0.5 ? "gabled" : "flat"), // Use OSM shape, or randomly vary flat vs pitched roofs
  geometry: coords
});
        }
      }
    });

    return { roads, buildings };
  } catch (parseError) {
    console.error("Failed to extract OSM architecture layer:", parseError);
    return { roads: [], buildings: [] };
  }
}