const $ = (id) => document.getElementById(id);

const weatherCodes = {
  0: ["Clear", "☀"], 1: ["Mostly clear", "🌤"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁"], 45: ["Fog", "🌫"], 48: ["Rime fog", "🌫"],
  51: ["Light drizzle", "🌦"], 53: ["Drizzle", "🌦"], 55: ["Heavy drizzle", "🌧"],
  61: ["Light rain", "🌦"], 63: ["Rain", "🌧"], 65: ["Heavy rain", "🌧"],
  71: ["Light snow", "🌨"], 73: ["Snow", "🌨"], 75: ["Heavy snow", "❄"],
  80: ["Light rain showers", "🌧"], 81: ["Moderate rain showers", "🌧"], 82: ["Violent rain showers", "⛈"],
  95: ["Thunderstorm", "⛈"], 96: ["Thunderstorm with hail", "⛈"], 99: ["Thunderstorm, heavy hail", "⛈"]
};

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fullDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function showStatus(message, error = false) {
  $("status").textContent = message;
  $("status").style.color = error ? "#ffb5b5" : "#aeb7c7";
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

async function loadWeather(latitude, longitude, cityName) {
  showStatus("Getting the latest forecast...");
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude, longitude,
      current: "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "4"
    });
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not get weather data");
    const data = await response.json();
    const current = data.current;
    const [description, icon] = weatherCodes[current.weather_code] || ["Unknown weather", "☁"];
    const now = new Date();

    $("weekday").textContent = fullDays[now.getDay()];
    $("date").textContent = formatDate(now);
    $("location").textContent = cityName;
    $("currentIcon").textContent = icon;
    $("temperature").textContent = Math.round(current.temperature_2m);
    $("condition").textContent = description;
    $("precipitation").textContent = `${Math.round(current.precipitation)} mm`;
    $("humidity").textContent = `${current.relative_humidity_2m}%`;
    $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;

    const forecast = $("forecast");
    forecast.innerHTML = "";
    data.daily.time.forEach((dateString, index) => {
      const date = new Date(`${dateString}T12:00:00`);
      const code = data.daily.weather_code[index];
      const [, dayIcon] = weatherCodes[code] || ["", "☁"];
      const day = document.createElement("div");
      day.className = `forecast-day${index === 0 ? " active" : ""}`;
      const label = index === 0 ? "Today" : dayNames[date.getDay()];
      day.innerHTML = `<span class="small-icon">${dayIcon}</span><span>${label}</span><b>${Math.round(data.daily.temperature_2m_max[index])}°C</b>`;
      forecast.appendChild(day);
    });
    showStatus("Forecast updated");
  } catch (error) {
    showStatus(error.message || "Failed to load weather", true);
  }
}

async function searchCity(city) {
  if (!city.trim()) return;
  showStatus("Searching for the city...");
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({ name: city.trim(), count: "1", language: "en", format: "json" });
    const response = await fetch(url);
    if (!response.ok) throw new Error("City search failed");
    const result = await response.json();
    if (!result.results?.length) throw new Error("City not found. Try another name.");
    const place = result.results[0];
    const location = [place.name, place.country_code].filter(Boolean).join(", ");
    await loadWeather(place.latitude, place.longitude, location);
  } catch (error) {
    showStatus(error.message, true);
  }
}

$("searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity($("cityInput").value);
});

loadWeather(42.8746, 74.5698, "Bishkek, KG");
