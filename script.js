const API_KEY = "00eae31bd0a34a88a5c132520260912";
const BASE_URL = "https://api.weatherapi.com/v1";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const suggestions = document.getElementById("suggestions");
const message = document.getElementById("message");
const loader = document.getElementById("loader");
const weatherContent = document.getElementById("weatherContent");

let selectedLocation = null;
let searchTimer = null;

cityInput.addEventListener("input", () => {
    selectedLocation = null;
    clearTimeout(searchTimer);

    const query = cityInput.value.trim();

    if (query.length < 2) {
        suggestions.classList.add("hidden");
        return;
    }

    searchTimer = setTimeout(() => {
        getSuggestions(query);
    }, 350);
});

searchBtn.addEventListener("click", searchWeather);

cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();

        if (selectedLocation) {
            loadWeather(selectedLocation);
        } else {
            searchWeather();
        }
    }
});

document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-wrapper")) {
        suggestions.classList.add("hidden");
    }
});

// Find matching cities and countries
async function getSuggestions(query) {
    try {
        const response = await fetch(
            `${BASE_URL}/search.json?key=${API_KEY}&q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || "Search failed.");
        }

        showSuggestions(data);

    } catch (error) {
        suggestions.classList.add("hidden");
        message.textContent = error.message;
    }
}

// Display city suggestions
function showSuggestions(locations) {
    suggestions.innerHTML = "";

    if (!locations.length) {
        suggestions.classList.add("hidden");
        message.textContent = "No matching city found.";
        return;
    }

    message.textContent = "";

    locations.forEach((location) => {
        const button = document.createElement("button");
        button.className = "suggestion-item";
        button.type = "button";

        const cityName = document.createElement("span");
        cityName.textContent = location.name;

        const countryName = document.createElement("small");
        countryName.textContent =
            [location.region, location.country]
                .filter(Boolean)
                .join(", ");

        button.append(cityName, countryName);

        button.addEventListener("click", () => {
            selectedLocation = location;

            cityInput.value =
                `${location.name}, ${location.country}`;

            suggestions.classList.add("hidden");
            loadWeather(location);
        });

        suggestions.appendChild(button);
    });

    suggestions.classList.remove("hidden");
}

// Search button action
async function searchWeather() {
    const query = cityInput.value.trim();

    if (!query) {
        showError("Please enter a city name.");
        return;
    }

    if (selectedLocation) {
        loadWeather(selectedLocation);
        return;
    }

    message.textContent = "Choose the correct city and country.";

    await getSuggestions(query);
}

// Load weather for selected location
async function loadWeather(location) {
    const locationQuery = location.id
        ? `id:${location.id}`
        : `${location.name},${location.country}`;

    suggestions.classList.add("hidden");
    message.textContent = "";
    weatherContent.classList.add("hidden");
    loader.classList.remove("hidden");
    searchBtn.disabled = true;

    try {
        const response = await fetch(
            `${BASE_URL}/forecast.json?key=${API_KEY}&q=${encodeURIComponent(locationQuery)}&days=5&aqi=no&alerts=no`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || "Unable to get weather data.");
        }

        displayWeather(data);

    } catch (error) {
        showError(error.message);

    } finally {
        loader.classList.add("hidden");
        searchBtn.disabled = false;
    }
}

// Display current weather
function displayWeather(data) {
    const current = data.current;
    const location = data.location;

    document.getElementById("cityName").textContent =
        `${location.name}, ${location.country}`;

    document.getElementById("localTime").textContent =
        `Local Time: ${location.localtime}`;

    document.getElementById("temperature").textContent =
        `${current.temp_c}°C`;

    document.getElementById("condition").textContent =
        current.condition.text;

    document.getElementById("weatherIcon").src =
        "https:" + current.condition.icon;

    document.getElementById("humidity").textContent =
        `${current.humidity}%`;

    document.getElementById("wind").textContent =
        `${current.wind_kph} km/h`;

    document.getElementById("pressure").textContent =
        `${current.pressure_mb} mb`;

    displayForecast(data.forecast.forecastday);
    changeBackground(current.condition.text);

    weatherContent.classList.remove("hidden");
    message.textContent = "";
}

// Display 5-day forecast
function displayForecast(days) {
    const forecastContainer = document.getElementById("forecast");

    forecastContainer.innerHTML = "";

    days.forEach((day) => {
        const date = new Date(day.date + "T00:00:00");

        const card = document.createElement("div");
        card.className = "forecast-card";

        const dateText = document.createElement("p");
        dateText.textContent = date.toLocaleDateString("en-US", {
            weekday: "short"
        });

        const icon = document.createElement("img");
        icon.src = "https:" + day.day.condition.icon;
        icon.alt = day.day.condition.text;

        const condition = document.createElement("p");
        condition.textContent = day.day.condition.text;

        const temperature = document.createElement("h3");
        temperature.textContent =
            `${day.day.maxtemp_c}° / ${day.day.mintemp_c}°C`;

        card.append(dateText, icon, condition, temperature);
        forecastContainer.appendChild(card);
    });
}

// Change background based on weather
function changeBackground(condition) {
    const weather = condition.toLowerCase();

    if (weather.includes("rain") || weather.includes("drizzle")) {
        document.body.style.background =
            "linear-gradient(135deg, #263238, #455a64, #607d8b)";

    } else if (weather.includes("snow")) {
        document.body.style.background =
            "linear-gradient(135deg, #78909c, #b0bec5, #e3f2fd)";

    } else if (
        weather.includes("sun") ||
        weather.includes("clear")
    ) {
        document.body.style.background =
            "linear-gradient(135deg, #f7971e, #ffd200, #56ccf2)";

    } else {
        document.body.style.background =
            "linear-gradient(135deg, #101b3d, #274c77, #6096ba)";
    }
}

// Display error
function showError(error) {
    message.textContent = error;
    weatherContent.classList.add("hidden");
}

// Load default city
async function loadDefaultCity() {
    cityInput.value = "Kathmandu";

    try {
        const response = await fetch(
            `${BASE_URL}/search.json?key=${API_KEY}&q=Kathmandu`
        );

        const locations = await response.json();

        if (!response.ok) {
            throw new Error(locations.error?.message || "Unable to find default city.");
        }

        const kathmandu = locations.find(
            (place) =>
                place.name.toLowerCase() === "kathmandu" &&
                place.country.toLowerCase() === "nepal"
        );

        if (kathmandu) {
            selectedLocation = kathmandu;
            loadWeather(kathmandu);
        }

    } catch (error) {
        showError(error.message);
    }
}

loadDefaultCity();
