const $ = (id) => document.getElementById(id);

const ICONS = {
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="4.5"/>
    <path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/>
  </svg>`,
  partlyCloudy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3v1.5M5.6 5.6l1.1 1.1M3 12h1.5M17.3 6.7l1.1-1.1"/>
    <path d="M8.5 12a3.5 3.5 0 0 1 6.4-1.9"/>
    <path d="M8 19h8.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 7.2 13.5 3 3 0 0 0 8 19z"/>
  </svg>`,
  cloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.8 11.5 3.5 3.5 0 0 0 7 18z"/>
  </svg>`,
  rain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 15h10a3.8 3.8 0 0 0 .4-7.58A5.2 5.2 0 0 0 7.1 8.8 3.2 3.2 0 0 0 7 15z"/>
    <path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>
  </svg>`,
  snow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 15h10a3.8 3.8 0 0 0 .4-7.58A5.2 5.2 0 0 0 7.1 8.8 3.2 3.2 0 0 0 7 15z"/>
    <path d="M9 18.5h.01M12 19.5h.01M15 18.5h.01"/>
  </svg>`,
  storm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 15h10a3.8 3.8 0 0 0 .4-7.58A5.2 5.2 0 0 0 7.1 8.8 3.2 3.2 0 0 0 7 15z"/>
    <path d="M12.5 15l-2 4h3l-1.5 3"/>
  </svg>`
};

const weatherCodes = {
  0: ["Sunny", "sun"], 1: ["Mostly clear", "sun"], 2: ["Partly cloudy", "partlyCloudy"],
  3: ["Overcast", "cloud"], 45: ["Fog", "cloud"], 48: ["Rime fog", "cloud"],
  51: ["Light drizzle", "rain"], 53: ["Drizzle", "rain"], 55: ["Heavy drizzle", "rain"],
  61: ["Light rain", "rain"], 63: ["Rain", "rain"], 65: ["Heavy rain", "rain"],
  71: ["Light snow", "snow"], 73: ["Snow", "snow"], 75: ["Heavy snow", "snow"],
  80: ["Rain showers", "rain"], 81: ["Rain showers", "rain"], 82: ["Heavy showers", "storm"],
  95: ["Thunderstorm", "storm"], 96: ["Thunderstorm", "storm"], 99: ["Thunderstorm", "storm"]
};

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fullDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

let dailyForecast = [];
let currentCity = "Bishkek, KG";

function showError(message) {
  const statusEl = $("status");
  if (!message) {
    statusEl.hidden = true;
    statusEl.textContent = "";
    return;
  }
  statusEl.textContent = message;
  statusEl.hidden = false;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function formatTemp(value) {
  const rounded = Math.round(value);
  return rounded >= 0 && rounded < 10 ? `0${rounded}` : `${rounded}`;
}

function selectDay(index) {
  const item = dailyForecast[index];
  if (!item) return;

  $("weekday").textContent = item.weekday;
  $("date").textContent = item.dateFormatted;
  $("location").textContent = currentCity;
  $("currentIcon").innerHTML = ICONS[item.iconKey];
  $("temperature").textContent = Math.round(item.temp);
  $("condition").textContent = item.description;
  $("precipitation").textContent = `${item.precipitation}%`;
  $("humidity").textContent = `${item.humidity}%`;
  $("wind").textContent = `${Math.round(item.wind)} km/h`;

  document.querySelectorAll(".forecast-day").forEach((card, i) => {
    card.classList.toggle("active", i === index);
  });
}

function renderForecastCards() {
  const forecastEl = $("forecast");
  forecastEl.innerHTML = "";

  dailyForecast.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = `forecast-day${index === 0 ? " active" : ""}`;
    card.innerHTML = `
      <span class="small-icon">${ICONS[item.iconKey]}</span>
      <span>${item.shortDay}</span>
      <b>${formatTemp(item.temp)} °C</b>
    `;
    card.addEventListener("click", () => selectDay(index));
    forecastEl.appendChild(card);
  });
}

async function loadWeather(latitude, longitude, cityName) {
  showError("");
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude,
      longitude,
      current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max",
      timezone: "auto",
      forecast_days: "4"
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load weather");
    const data = await response.json();

    currentCity = cityName;
    const current = data.current;

    dailyForecast = data.daily.time.map((dateString, index) => {
      const date = new Date(`${dateString}T12:00:00`);
      const code = index === 0 ? current.weather_code : data.daily.weather_code[index];
      const [description, iconKey] = weatherCodes[code] || ["Cloudy", "cloud"];

      return {
        weekday: fullDays[date.getDay()],
        shortDay: dayNames[date.getDay()],
        dateFormatted: formatDate(date),
        iconKey,
        description,
        temp: index === 0 ? current.temperature_2m : data.daily.temperature_2m_max[index],
        precipitation: data.daily.precipitation_probability_max[index] ?? 0,
        humidity: index === 0 ? current.relative_humidity_2m : Math.round(data.daily.relative_humidity_2m_mean[index] ?? 0),
        wind: index === 0 ? current.wind_speed_10m : data.daily.wind_speed_10m_max[index]
      };
    });

    renderForecastCards();
    selectDay(0);
  } catch (error) {
    showError(error.message || "Failed to load weather");
  }
}

async function searchCity(city) {
  if (!city.trim()) return;
  showError("");
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({
      name: city.trim(),
      count: "1",
      language: "en",
      format: "json"
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error("City search failed");
    const result = await response.json();
    if (!result.results?.length) throw new Error("City not found");

    const place = result.results[0];
    const location = [place.name, place.country_code].filter(Boolean).join(", ");
    await loadWeather(place.latitude, place.longitude, location);

    $("searchForm").hidden = true;
    $("changeLocationBtn").hidden = false;
    $("cityInput").value = "";
  } catch (error) {
    showError(error.message);
  }
}

$("changeLocationBtn").addEventListener("click", () => {
  $("changeLocationBtn").hidden = true;
  $("searchForm").hidden = false;
  $("cityInput").focus();
});

$("cityInput").addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("searchForm").hidden = true;
    $("changeLocationBtn").hidden = false;
    showError("");
  }
});

$("searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity($("cityInput").value);
});

loadWeather(42.8746, 74.5698, "Bishkek, KG");
