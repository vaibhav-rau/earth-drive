export async function geocodeCity(city) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`
  );

  const results = await response.json();

  if (!results.length) {
    throw new Error("City not found");
  }

  return {
    lat: Number(results[0].lat),
    lon: Number(results[0].lon),
  };
}