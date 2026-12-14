// ESMIRO Hub mobile preview — pulls live weather from Open-Meteo (no key needed)
const $ = id => document.getElementById(id);
async function loadWeather() {
  $('weather').textContent = 'loading…';
  try {
    const g = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=Tehran&count=1').then(r => r.json());
    const lat = g.results?.[0]?.latitude ?? 35.69, lon = g.results?.[0]?.longitude ?? 51.39;
    const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`).then(r => r.json());
    const c = w.current_weather;
    $('weather').textContent = `Tehran: ${Math.round(c.temperature)}°C, wind ${Math.round(c.windspeed)} km/h`;
  } catch (e) {
    $('weather').textContent = 'weather unavailable (offline?)';
  }
}
$('refresh').onclick = loadWeather;
loadWeather();
