// OpenWeatherMap setup:
// 1. Create a free account at https://openweathermap.org/
// 2. Generate an API key from your account dashboard.
// 3. Replace the placeholder below with your real key.
const API_KEY = "YOUR_API_KEY_HERE";

document.addEventListener("DOMContentLoaded", () => {
  const WEATHER_REFRESH_INTERVAL = 10 * 60 * 1000;
  const WEATHER_FALLBACK_MESSAGE = "Live weather unavailable - displaying default advisory.";

  const tourismLocations = [
    {
      name: "Puri Beach",
      weatherName: "Puri",
      coords: [19.8135, 85.8312],
      description: "A major coastal tourism destination known for beach activity, pilgrim travel, and cyclone exposure awareness.",
      className: "card-media-puri"
    },
    {
      name: "Konark Sun Temple",
      weatherName: "Konark",
      coords: [19.8876, 86.0945],
      description: "UNESCO-recognized heritage architecture located near the coast, drawing strong cultural tourism interest.",
      className: "card-media-konark"
    },
    {
      name: "Chilika Lake",
      weatherName: "Chilika",
      coords: [19.7, 85.3],
      description: "A brackish lagoon supporting ecotourism, bird habitats, fisheries, and sensitive coastal ecosystems.",
      className: "card-media-chilika"
    },
    {
      name: "Bhubaneswar",
      weatherName: "Bhubaneswar",
      coords: [20.2961, 85.8245],
      description: "Odisha's capital city and a major urban gateway for transport, tourism services, and regional planning.",
      className: "card-media-bhubaneswar"
    },
    {
      name: "Similipal National Park",
      weatherName: "Similipal",
      coords: [21.95, 86.35],
      description: "A protected forest landscape valued for biodiversity, nature tourism, and environmental conservation.",
      className: "card-media-similipal"
    }
  ];

  const defaultWeatherByLocation = {
    "Puri Beach": {
      temperature: "29 deg C",
      condition: "Partly cloudy",
      humidity: "72%",
      windSpeed: "18 km/h",
      status: "Safe for Travel",
      riskLevel: "Low",
      statusClass: "status-safe"
    },
    "Konark Sun Temple": {
      temperature: "30 deg C",
      condition: "Sunny intervals",
      humidity: "68%",
      windSpeed: "16 km/h",
      status: "Safe for Travel",
      riskLevel: "Low",
      statusClass: "status-safe"
    },
    "Chilika Lake": {
      temperature: "28 deg C",
      condition: "Light clouds",
      humidity: "74%",
      windSpeed: "21 km/h",
      status: "Safe for Travel",
      riskLevel: "Low",
      statusClass: "status-safe"
    },
    "Bhubaneswar": {
      temperature: "31 deg C",
      condition: "Clear weather",
      humidity: "61%",
      windSpeed: "14 km/h",
      status: "Safe for Travel",
      riskLevel: "Low",
      statusClass: "status-safe"
    },
    "Similipal National Park": {
      temperature: "26 deg C",
      condition: "Forest mist",
      humidity: "76%",
      windSpeed: "11 km/h",
      status: "Safe for Travel",
      riskLevel: "Low",
      statusClass: "status-safe"
    }
  };

  const cycloneEvents = [
    { title: "2013 Cyclone Phailin", details: "Major coastal impact across eastern Odisha." },
    { title: "2014 Cyclone Hudhud", details: "Strong wind and heavy rain influence along the coast." },
    { title: "2018 Cyclone Titli", details: "Triggered landslides and severe rain in southern Odisha." },
    { title: "2019 Cyclone Fani", details: "High-impact storm affecting Puri and Bhubaneswar corridor." },
    { title: "2020 Cyclone Amphan", details: "Peripheral effects with rain and wind stress in coastal districts." },
    { title: "2021 Cyclone Yaas", details: "Storm surge and coastal flooding concerns along the delta belt." },
    { title: "2022 Cyclonic Depression BOB-03", details: "Heavy rainfall episode linked to Bay of Bengal circulation." },
    { title: "2023 Cyclone Michaung", details: "Regional preparedness elevated due to nearby cyclone activity." },
    { title: "2024 Pre-monsoon Cyclonic Watch", details: "Preparedness drills activated across Odisha coast." },
    { title: "2025 Coastal Storm Advisory", details: "Localized marine caution and beach safety alerts issued." }
  ];

  const floodEvents = [
    { title: "Mahanadi Flood 2016", details: "River basin flooding affected multiple downstream settlements." },
    { title: "Subarnarekha Flood 2017", details: "Northern Odisha witnessed waterlogging and transport disruption." },
    { title: "Baitarani Flood 2018", details: "Heavy runoff created flood alerts in delta-linked zones." },
    { title: "Mahanadi Flood 2020", details: "Monsoon discharge caused extensive lowland flooding." },
    { title: "Coastal Flood 2021", details: "Rainfall accumulation and tidal conditions affected coastal roads." },
    { title: "Coastal Flood 2022", details: "Localized inundation reported near estuarine settlements." },
    { title: "Brahmani Basin Alert 2023", details: "Reservoir release monitoring heightened in interior districts." },
    { title: "Delta Waterlogging 2023", details: "Slow drainage conditions affected agricultural and tourism access roads." },
    { title: "Monsoon Flood Alert 2024", details: "Flood advisory issued for vulnerable river embankment areas." },
    { title: "Lowland Flood Watch 2025", details: "Pre-emptive alert for heavy rainfall accumulation in coastal Odisha." }
  ];

  const cardsContainer = document.getElementById("tourism-cards");
  const weatherContainer = document.getElementById("weather-summary");
  const liveWeatherContainer = document.getElementById("live-weather-status");
  const advisoryContainer = document.getElementById("travel-advisory-panel");
  const cycloneContainer = document.getElementById("cyclone-events");
  const floodContainer = document.getElementById("flood-events");
  const tourismToggle = document.getElementById("tourism-toggle");
  const riskToggle = document.getElementById("risk-toggle");
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.querySelector(".nav-menu");

  const markerLookup = new Map();
  const cardLookup = new Map();
  let latestWeatherState = buildFallbackWeatherState();

  tourismLocations.forEach((location, index) => {
    const card = document.createElement("article");
    card.className = "card fade-in";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View ${location.name} on the map`);
    card.dataset.locationName = location.name;
    card.style.animationDelay = `${index * 120}ms`;
    card.innerHTML = `
      <div class="card-media ${location.className}" aria-hidden="true"></div>
      <div class="card-body">
        <h3>${location.name}</h3>
        <p>${location.description}</p>
        <span class="coords">${location.coords[0].toFixed(4)}, ${location.coords[1].toFixed(4)}</span>
        <div class="card-weather">
          <div class="card-weather-line">
            <span>Current Weather</span>
            <strong data-weather-condition>${defaultWeatherByLocation[location.name].condition}</strong>
          </div>
          <div class="card-weather-line">
            <span>Travel Safety</span>
            <strong>
              <span class="status-pill ${defaultWeatherByLocation[location.name].statusClass}" data-weather-status>
                ${defaultWeatherByLocation[location.name].status}
              </span>
            </strong>
          </div>
        </div>
      </div>
    `;
    cardsContainer.appendChild(card);
    cardLookup.set(location.name, card);
  });

  cycloneEvents.forEach((item) => {
    const entry = document.createElement("div");
    entry.className = "report-entry";
    entry.innerHTML = `
      <strong>${item.title}</strong>
      <span>${item.details}</span>
    `;
    cycloneContainer.appendChild(entry);
  });

  floodEvents.forEach((item) => {
    const entry = document.createElement("div");
    entry.className = "report-entry";
    entry.innerHTML = `
      <strong>${item.title}</strong>
      <span>${item.details}</span>
    `;
    floodContainer.appendChild(entry);
  });

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const odishaBounds = L.latLngBounds([17.5, 81.5], [23.5, 88.5]);

  const map = L.map("map", {
    center: [20.9517, 85.0985],
    zoom: 8,
    zoomControl: true,
    scrollWheelZoom: true,
    preferCanvas: true,
    maxBoundsViscosity: 1.0
  });

  map.setMaxBounds(odishaBounds);

  const baseLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  const tourismLayer = L.layerGroup();
  const hazardLayer = L.layerGroup();

  const tourismIcon = L.divIcon({
    className: "custom-div-icon",
    html: '<div class="tourism-marker" aria-hidden="true"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10]
  });

  tourismLocations.forEach((location) => {
    const marker = L.marker(location.coords, {
      icon: tourismIcon,
      title: location.name,
      riseOnHover: true
    }).bindPopup(`
      <div>
        <h3 class="popup-title">${location.name}</h3>
        <p class="popup-text">${location.description}</p>
        <p class="popup-text">Coordinates: ${location.coords[0].toFixed(4)}, ${location.coords[1].toFixed(4)}</p>
      </div>
    `);

    marker.on("click", () => {
      highlightCard(location.name);
    });

    tourismLayer.addLayer(marker);
    markerLookup.set(location.name, marker);
  });

  const cycloneZone = L.circle([20.3, 86.5], {
    radius: 70000,
    color: "#ff8787",
    weight: 2,
    fillColor: "#ff4d5a",
    fillOpacity: 0.28,
    className: "pulse-circle"
  }).bindPopup(`
    <div>
      <h3 class="popup-title">Cyclone Risk Zone</h3>
      <p class="popup-text">High Cyclone Risk Zone - Frequent storms recorded.</p>
    </div>
  `);

  const floodZone = L.polygon(
    [
      [20.55, 86.15],
      [20.75, 86.45],
      [20.58, 86.82],
      [20.2, 86.76],
      [20.1, 86.32]
    ],
    {
      color: "#63a9ff",
      weight: 2,
      fillColor: "#2d7ff9",
      fillOpacity: 0.26
    }
  ).bindPopup(`
    <div>
      <h3 class="popup-title">Flood Zone</h3>
      <p class="popup-text">Flood Risk Zone - Delta and lowland inundation potential during heavy rainfall.</p>
    </div>
  `);

  const coastalBeltZone = L.polygon(
    [
      [19.65, 85.85],
      [20.1, 86.15],
      [20.7, 86.95],
      [20.25, 87.18],
      [19.72, 86.55],
      [19.45, 86.1]
    ],
    {
      color: "#ffaf5f",
      weight: 2,
      fillColor: "#ff8c2f",
      fillOpacity: 0.2
    }
  ).bindPopup(`
    <div>
      <h3 class="popup-title">High Risk Coastal Belt</h3>
      <p class="popup-text">High coastal exposure belt - Elevated storm surge and shoreline hazard sensitivity.</p>
    </div>
  `);

  hazardLayer.addLayer(cycloneZone);
  hazardLayer.addLayer(floodZone);
  hazardLayer.addLayer(coastalBeltZone);

  tourismLayer.addTo(map);
  hazardLayer.addTo(map);

  L.control.layers(
    { OpenStreetMap: baseLayer },
    {
      "Tourism Locations": tourismLayer,
      "Hazard Overlays": hazardLayer
    },
    { collapsed: false, position: "topright" }
  ).addTo(map);

  function buildFallbackWeatherState() {
    const state = {};

    tourismLocations.forEach((location) => {
      state[location.name] = {
        ...defaultWeatherByLocation[location.name],
        advisory: WEATHER_FALLBACK_MESSAGE,
        source: "fallback"
      };
    });

    return state;
  }

  function getRiskInfo(conditionText, windSpeedKmh) {
    const normalizedCondition = conditionText.toLowerCase();
    const heavyRainKeywords = ["thunderstorm", "heavy rain", "extreme rain", "shower rain", "rain"];

    if (windSpeedKmh > 40) {
      return {
        status: "Cyclone Risk Warning",
        riskLevel: "High",
        statusClass: "status-risk",
        advisory: "High wind conditions detected. Coastal tourism should be reviewed carefully."
      };
    }

    if (heavyRainKeywords.some((keyword) => normalizedCondition.includes(keyword))) {
      return {
        status: "Flood Risk Possible",
        riskLevel: "Caution",
        statusClass: "status-caution",
        advisory: "Rainfall conditions may affect road access, lowlands, or waterfront movement."
      };
    }

    if (normalizedCondition.includes("clear") || normalizedCondition.includes("cloud")) {
      return {
        status: "Safe for Travel",
        riskLevel: "Low",
        statusClass: "status-safe",
        advisory: "Conditions are favorable for general tourism activity."
      };
    }

    return {
      status: "Travel with Caution",
      riskLevel: "Caution",
      statusClass: "status-caution",
      advisory: "Monitor local updates before coastal or long-distance travel."
    };
  }

  function renderWeatherPanels(weatherState, options = {}) {
    const fallback = options.fallback === true;
    const weatherLocations = tourismLocations.map((location) => weatherState[location.name]);
    const highestRisk = weatherLocations.find((item) => item.statusClass === "status-risk")
      || weatherLocations.find((item) => item.statusClass === "status-caution")
      || weatherLocations[0];

    liveWeatherContainer.innerHTML = "";
    weatherContainer.innerHTML = "";
    advisoryContainer.innerHTML = "";

    if (fallback) {
      const fallbackMessage = document.createElement("p");
      fallbackMessage.className = "fallback-message";
      fallbackMessage.textContent = WEATHER_FALLBACK_MESSAGE;
      liveWeatherContainer.appendChild(fallbackMessage.cloneNode(true));
      weatherContainer.appendChild(fallbackMessage.cloneNode(true));
      advisoryContainer.appendChild(fallbackMessage);
    }

    tourismLocations.forEach((location) => {
      const weather = weatherState[location.name];
      const weatherCard = document.createElement("div");
      weatherCard.className = "live-weather-card";
      weatherCard.innerHTML = `
        <div class="live-weather-header">
          <strong>${location.weatherName}</strong>
          <span class="status-pill ${weather.statusClass}">${weather.riskLevel}</span>
        </div>
        <div class="live-weather-meta">
          <div>
            <span>Temperature</span>
            <strong>${weather.temperature}</strong>
          </div>
          <div>
            <span>Condition</span>
            <strong>${weather.condition}</strong>
          </div>
          <div>
            <span>Humidity</span>
            <strong>${weather.humidity}</strong>
          </div>
          <div>
            <span>Wind</span>
            <strong>${weather.windSpeed}</strong>
          </div>
        </div>
      `;
      liveWeatherContainer.appendChild(weatherCard);
    });

    const summaryMetrics = [
      { label: "Live Weather", value: `${highestRisk.temperature} / ${highestRisk.condition}` },
      { label: "Travel Advisory", value: highestRisk.advisory },
      { label: "Risk Level", value: highestRisk.status }
    ];

    summaryMetrics.forEach((metric) => {
      const metricElement = document.createElement("div");
      metricElement.className = "weather-metric";
      metricElement.innerHTML = `
        <span>${metric.label}</span>
        <strong>${metric.value}</strong>
      `;
      weatherContainer.appendChild(metricElement);
    });

    tourismLocations.forEach((location) => {
      const weather = weatherState[location.name];
      const line = document.createElement("div");
      line.className = "advisory-line";
      line.innerHTML = `
        <span>${location.weatherName}</span>
        <strong>${weather.status}</strong>
      `;
      advisoryContainer.appendChild(line);
    });
  }

  function updateCardWeather(weatherState) {
    tourismLocations.forEach((location) => {
      const card = cardLookup.get(location.name);
      const weather = weatherState[location.name];

      if (!card || !weather) {
        return;
      }

      const conditionElement = card.querySelector("[data-weather-condition]");
      const statusElement = card.querySelector("[data-weather-status]");

      if (conditionElement) {
        conditionElement.textContent = `${weather.condition} | ${weather.temperature}`;
      }

      if (statusElement) {
        statusElement.textContent = weather.status;
        statusElement.className = `status-pill ${weather.statusClass}`;
      }
    });
  }

  async function fetchWeatherForLocation(location) {
    const endpoint = new URL("https://api.openweathermap.org/data/2.5/weather");
    endpoint.searchParams.set("lat", String(location.coords[0]));
    endpoint.searchParams.set("lon", String(location.coords[1]));
    endpoint.searchParams.set("appid", API_KEY);
    endpoint.searchParams.set("units", "metric");

    const response = await fetch(endpoint.toString());

    if (!response.ok) {
      throw new Error(`Weather request failed for ${location.weatherName}`);
    }

    const data = await response.json();
    const condition = data.weather && data.weather[0] ? data.weather[0].description : "Unavailable";
    const windSpeedKmh = Math.round(((data.wind && data.wind.speed) || 0) * 3.6);
    const riskInfo = getRiskInfo(condition, windSpeedKmh);

    return {
      temperature: `${Math.round(data.main.temp)} deg C`,
      condition: titleCase(condition),
      humidity: `${data.main.humidity}%`,
      windSpeed: `${windSpeedKmh} km/h`,
      status: riskInfo.status,
      riskLevel: riskInfo.riskLevel,
      statusClass: riskInfo.statusClass,
      advisory: riskInfo.advisory,
      source: "live"
    };
  }

  async function refreshWeatherData() {
    if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
      latestWeatherState = buildFallbackWeatherState();
      renderWeatherPanels(latestWeatherState, { fallback: true });
      updateCardWeather(latestWeatherState);
      return;
    }

    try {
      const results = await Promise.all(
        tourismLocations.map(async (location) => [location.name, await fetchWeatherForLocation(location)])
      );

      latestWeatherState = Object.fromEntries(results);
      renderWeatherPanels(latestWeatherState);
      updateCardWeather(latestWeatherState);
    } catch (error) {
      latestWeatherState = buildFallbackWeatherState();
      renderWeatherPanels(latestWeatherState, { fallback: true });
      updateCardWeather(latestWeatherState);
      console.warn(WEATHER_FALLBACK_MESSAGE, error);
    }
  }

  function titleCase(value) {
    return value.replace(/\b\w/g, (char) => char.toUpperCase());
  }

  function highlightCard(locationName) {
    cardLookup.forEach((card, name) => {
      card.classList.toggle("is-active", name === locationName);
    });
  }

  function focusLocation(locationName) {
    const marker = markerLookup.get(locationName);
    const card = cardLookup.get(locationName);

    if (!marker || !card) {
      return;
    }

    if (!map.hasLayer(tourismLayer)) {
      tourismLayer.addTo(map);
      tourismToggle.checked = true;
    }

    highlightCard(locationName);
    map.flyTo(marker.getLatLng(), 11, {
      animate: true,
      duration: 1.6
    });

    window.setTimeout(() => {
      marker.openPopup();
    }, 850);
  }

  cardLookup.forEach((card, locationName) => {
    card.addEventListener("click", () => {
      focusLocation(locationName);
    });

    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        focusLocation(locationName);
      }
    });
  });

  tourismToggle.addEventListener("change", (event) => {
    if (event.target.checked) {
      tourismLayer.addTo(map);
    } else {
      map.removeLayer(tourismLayer);
    }
  });

  riskToggle.addEventListener("change", (event) => {
    if (event.target.checked) {
      hazardLayer.addTo(map);
    } else {
      map.removeLayer(hazardLayer);
    }
  });

  map.whenReady(() => {
    setTimeout(() => {
      map.invalidateSize({ animate: true });
      map.fitBounds(odishaBounds, { padding: [20, 20] });
    }, 250);
  });

  map.on("popupopen", (event) => {
    const source = event.popup._source;
    if (source && source.options && source.options.title) {
      highlightCard(source.options.title);
    }
  });

  window.addEventListener("resize", () => {
    map.invalidateSize();
  });

  renderWeatherPanels(latestWeatherState, { fallback: true });
  updateCardWeather(latestWeatherState);
  refreshWeatherData();
  window.setInterval(refreshWeatherData, WEATHER_REFRESH_INTERVAL);

  // Future compatibility:
  // Landsat or other satellite raster imagery can be inserted after the base map using:
  // const landsatOverlay = L.imageOverlay("path/to/landsat-image.png", imageBounds, { opacity: 0.55 });
  // landsatOverlay.addTo(map);
  // This is the ideal place to layer district-specific remote sensing imagery above OpenStreetMap
  // and below the tourism or hazard overlays for richer GIS analysis.
});
