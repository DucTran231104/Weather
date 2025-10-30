// script.js
const API_BASE = "https://api.open-meteo.com/v1/forecast";
const el = id => document.getElementById(id);

// Elements
const latEl = el('lat');
const lonEl = el('lon');
const btnFetch = el('btnFetch');
const btnCSV = el('btnCSV');
const hoursSelect = el('hoursSelect');
const statusEl = el('status');
const hourlyTbody = document.querySelector('#hourlyTable tbody');
const curTemp = el('curTemp');
const curWind = el('curWind');
const curStatus = el('curStatus');
const curWindDir = el('curWindDir');
const curTime = el('curTime');
const showLat = el('showLat'); const showLon = el('showLon'); const showTZ = el('showTZ');
const summaryGrid = document.getElementById('summaryGrid');
const themeButtons = Array.from(document.querySelectorAll('.theme-btn'));

// Chart setup
let chart;
function createChart(labels, tempData, windData) {
    const ctx = document.getElementById('weatherChart').getContext('2d');
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Temp (°C)',
                    data: tempData,
                    yAxisID: 'y1',
                    tension: 0.25,
                    borderWidth: 2,
                    pointRadius: 0,
                },
                {
                    label: 'Wind (m/s)',
                    data: windData,
                    yAxisID: 'y2',
                    tension: 0.25,
                    borderWidth: 2,
                    pointRadius: 0,
                }
            ]
        },
        options: {
            interaction: { mode: 'index', intersect: false },
            scales: {
                x: { display: true, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
                y1: { type: 'linear', position: 'left', title: { display: true, text: '°C' } },
                y2: { type: 'linear', position: 'right', title: { display: true, text: 'm/s' }, grid: { drawOnChartArea: false } }
            },
            plugins: { legend: { position: 'top' } },
            maintainAspectRatio: false,
        }
    });
}

// Helper: fetch
async function fetchWeather(lat, lon) {
    statusEl.textContent = "Loading data...";
    try {
        const params = new URLSearchParams({
            latitude: lat,
            longitude: lon,
            hourly: "temperature_2m,relative_humidity_2m,wind_speed_10m",
            current_weather: "true",
            timezone: "auto"
        });
        const url = `${API_BASE}?${params.toString()}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
        const data = await res.json();
        return data;
    } catch (e) {
        throw e;
    }
}

// Render
function fillOverview(data) {
    const cur = data.current_weather;
    curTemp.textContent = cur?.temperature ?? '—';
    curWind.textContent = cur?.windspeed ?? '—';
    curWindDir.textContent = cur?.winddirection ?? '—';
    curTime.textContent = cur?.time ?? '—';

    showLat.textContent = data.latitude ?? '';
    showLon.textContent = data.longitude ?? '';
    showTZ.textContent = data.timezone ?? '';
}

function computeSummary(arr) {
    const clean = arr.filter(v => typeof v === 'number' && !isNaN(v));
    if (!clean.length) return { min: '—', max: '—', avg: '—' };
    const min = Math.min(...clean);
    const max = Math.max(...clean);
    const avg = (clean.reduce((a, b) => a + b, 0) / clean.length);
    return { min, max, avg: Math.round(avg * 100) / 100 };
}

function renderSummary(hourly, limit) {
    const tempArr = hourly.temperature_2m.slice(0, limit);
    const humArr = hourly.relative_humidity_2m.slice(0, limit);
    const windArr = hourly.wind_speed_10m.slice(0, limit);

    const t = computeSummary(tempArr);
    const h = computeSummary(humArr);
    const w = computeSummary(windArr);

    summaryGrid.innerHTML = `
    <div class="stat-box"><div class="label">Temp min</div><div class="val">${t.min}</div></div>
    <div class="stat-box"><div class="label">Temp max</div><div class="val">${t.max}</div></div>
    <div class="stat-box"><div class="label">Temp avg</div><div class="val">${t.avg}</div></div>
    <div class="stat-box"><div class="label">Hum avg</div><div class="val">${h.avg}</div></div>
    <div class="stat-box"><div class="label">Wind avg</div><div class="val">${w.avg}</div></div>
  `;
}

function renderTable(hourly, limit) {
    hourlyTbody.innerHTML = '';
    const time = hourly.time;
    const temperature = hourly.temperature_2m;
    const humidity = hourly.relative_humidity_2m;
    const wind = hourly.wind_speed_10m;
    const n = (limit === 'all') ? time.length : Math.min(time.length, limit);

    for (let i = 0; i < n; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
      <td>${time[i].replace('T', ' ')}</td>
      <td>${temperature[i] ?? '—'}</td>
      <td>${humidity[i] ?? '—'}</td>
      <td>${wind[i] ?? '—'}</td>
    `;
        hourlyTbody.appendChild(tr);
    }
}

function renderChart(hourly, limit) {
    const time = hourly.time;
    const temperature = hourly.temperature_2m;
    const wind = hourly.wind_speed_10m;
    const n = (limit === 'all') ? time.length : Math.min(time.length, limit);

    const labels = time.slice(0, n).map(t => t.replace('T', ' '));
    const temps = temperature.slice(0, n);
    const winds = wind.slice(0, n);
    createChart(labels, temps, winds);
}

// CSV export
function exportCSV(hourly, limit) {
    const time = hourly.time;
    const temperature = hourly.temperature_2m;
    const humidity = hourly.relative_humidity_2m;
    const wind = hourly.wind_speed_10m;
    const n = (limit === 'all') ? time.length : Math.min(time.length, limit);

    const rows = [['time', 'temperature_2m', 'relative_humidity_2m', 'wind_speed_10m']];
    for (let i = 0; i < n; i++) rows.push([time[i], temperature[i], humidity[i], wind[i]]);
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `open-meteo-${latEl.value}_${lonEl.value}-${new Date().toISOString()}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
}

// Orchestrator
let lastData = null;
async function loadAndRender() {
    const lat = latEl.value;
    const lon = lonEl.value;
    const hoursChoice = hoursSelect.value;
    const limit = hoursChoice === 'all' ? 'all' : parseInt(hoursChoice, 10);

    statusEl.textContent = 'Calling API...';
    try {
        const data = await fetchWeather(lat, lon);
        lastData = data;

        fillOverview(data);
        renderSummary(data.hourly, limit === 'all' ? data.hourly.time.length : limit);
        renderTable(data.hourly, limit === 'all' ? 'all' : limit);
        renderChart(data.hourly, limit === 'all' ? 'all' : limit);

        statusEl.textContent = `Update: ${new Date().toLocaleString()}`;
    } catch (e) {
        console.error(e);
        statusEl.textContent = 'Lỗi: ' + e.message;
    }
}

// Events
btnFetch.addEventListener('click', loadAndRender);
btnCSV.addEventListener('click', () => {
    if (!lastData) { alert('No data to export yet'); return; }
    const limit = hoursSelect.value === 'all' ? 'all' : parseInt(hoursSelect.value, 10);
    exportCSV(lastData.hourly, limit);
});

// Theme switching
themeButtons.forEach(b => {
    b.addEventListener('click', () => {
        document.body.classList.remove('theme-modern', 'theme-data', 'theme-minimal');
        document.body.classList.add('theme-' + b.dataset.theme);
        themeButtons.forEach(x => x.classList.remove('active'));
        b.classList.add('active');
    });
});
function setWeatherIcon(temp) {
    const iconDiv = document.getElementById("weatherIcon");
    iconDiv.innerHTML = "";
    const icon = document.createElement("i");
    icon.classList.add("fa-solid");

    if (temp > 30) icon.classList.add("fa-sun");
    else if (temp > 20) icon.classList.add("fa-cloud-sun");
    else if (temp > 10) icon.classList.add("fa-cloud");
    else if (temp > 0) icon.classList.add("fa-cloud-rain");
    else icon.classList.add("fa-snowflake");

    iconDiv.appendChild(icon);
}
function fillOverview(data) {
    const cur = data.current_weather;
    curTemp.textContent = cur?.temperature ?? '—';
    curWind.textContent = cur?.windspeed ?? '—';
    curWindDir.textContent = cur?.winddirection ?? '—';
    curTime.textContent = cur?.time ?? '—';

    showLat.textContent = data.latitude ?? '';
    showLon.textContent = data.longitude ?? '';
    showTZ.textContent = data.timezone ?? '';

    if (cur?.weathercode !== undefined) {
        const { desc, icon } = mapWeatherCode(cur.weathercode);
        curStatus.textContent = desc;
        setWeatherIcon(icon);
    }
}

function mapWeatherCode(code) {
    const map = {
        0: { desc: "Clear sky", icon: "fa-sun" },
        1: { desc: "Slightly foggy", icon: "fa-cloud-sun" },
        2: { desc: "Cloudy", icon: "fa-cloud" },
        3: { desc: "Overcast", icon: "fa-cloud" },
        45: { desc: "Mist", icon: "fa-smog" },
        48: { desc: "Fog", icon: "fa-smog" },
        51: { desc: "Light drizzle", icon: "fa-cloud-rain" },
        53: { desc: "Moderate drizzle", icon: "fa-cloud-showers-heavy" },
        55: { desc: "Heavy drizzle", icon: "fa-cloud-showers-heavy" },
        61: { desc: "Light rain", icon: "fa-cloud-rain" },
        63: { desc: "Moderate rain", icon: "fa-cloud-showers-heavy" },
        65: { desc: "Heavy rain", icon: "fa-cloud-showers-heavy" },
        71: { desc: "Light snow", icon: "fa-snowflake" },
        73: { desc: "Moderate snow", icon: "fa-snowflake" },
        75: { desc: "Heavy snow", icon: "fa-snowflake" },
        80: { desc: "Light showers", icon: "fa-cloud-sun-rain" },
        81: { desc: "Moderate showers", icon: "fa-cloud-showers-heavy" },
        82: { desc: "Heavy showers", icon: "fa-cloud-showers-heavy" },
        95: { desc: "Thunderstorm", icon: "fa-cloud-bolt" },
        96: { desc: "Thunderstorm with light hail", icon: "fa-cloud-bolt" },
        99: { desc: "Thunderstorm with heavy hail", icon: "fa-cloud-bolt" }
    };
    return map[code] || { desc: "Không xác định", icon: "fa-circle-question" };
}
function setWeatherIcon(iconClass) {
    const iconDiv = document.getElementById("weatherIcon");
    iconDiv.innerHTML = ""; // Xóa icon cũ
    const icon = document.createElement("i");
    icon.classList.add("fa-solid", iconClass);
    iconDiv.appendChild(icon);
}


// initial load
window.addEventListener('load', () => {
    // create an empty chart so layout is fine
    createChart([], [], []);
    loadAndRender();
});
