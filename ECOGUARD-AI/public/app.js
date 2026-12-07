const $ = (id) => document.getElementById(id);

let timer = null;
let history = [];
let latest = null;

const chart = $("historyChart");
const ctx = chart.getContext("2d");

$("date").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
});

function makeReading() {
    return {
        time: new Date(),
        aqi: Math.floor(45 + Math.random() * 180),
        temperature: Number((20 + Math.random() * 18).toFixed(1)),
        ph: Number((5.5 + Math.random() * 3.5).toFixed(1))
    };
}

function getStatus(reading) {
    if (reading.aqi >= 151 || reading.ph < 6.5 || reading.ph > 8.5) {
        return "Warning";
    }

    if (reading.aqi >= 101 || reading.temperature >= 35) {
        return "Moderate";
    }

    return "Normal";
}

function getAlerts(reading) {
    const alerts = [];

    if (reading.aqi > 150) {
        alerts.push("High simulated air pollution detected.");
    } else if (reading.aqi > 100) {
        alerts.push("Moderate simulated air pollution detected.");
    }

    if (reading.temperature > 35) {
        alerts.push("High simulated temperature detected.");
    }

    if (reading.ph < 6.5 || reading.ph > 8.5) {
        alerts.push("Simulated water pH is outside the demo reference range.");
    }

    return alerts;
}

function updateDashboard(reading) {
    $("aqi").textContent = reading.aqi;
    $("temperature").textContent = reading.temperature + "°C";
    $("ph").textContent = reading.ph;

    let aqiStatus = "Good (demo)";
    if (reading.aqi > 150) aqiStatus = "Unhealthy (demo)";
    else if (reading.aqi > 100) aqiStatus = "Elevated (demo)";
    else if (reading.aqi > 50) aqiStatus = "Moderate (demo)";

    $("aqiStatus").textContent = aqiStatus;

    const alerts = getAlerts(reading);
    $("alertCount").textContent = alerts.length;

    $("alertsList").innerHTML = "";

    if (alerts.length === 0) {
        $("alertsList").innerHTML = '<li class="empty">No demo warnings right now.</li>';
    } else {
        alerts.forEach(message => {
            const li = document.createElement("li");
            li.textContent = "⚠️ " + message;
            $("alertsList").appendChild(li);
        });
    }
}

function addReading() {
    latest = makeReading();
    history.unshift(latest);

    // Keep the latest 100 records in this browser session.
    if (history.length > 100) {
        history.pop();
    }

    updateDashboard(latest);
    renderHistory();
    drawChart();
}

function renderHistory() {
    const body = $("historyBody");
    body.innerHTML = "";

    if (history.length === 0) {
        body.innerHTML = '<tr><td colspan="5" class="empty">No readings yet. Start the simulation.</td></tr>';
        return;
    }

    history.slice(0, 20).forEach(reading => {
        const status = getStatus(reading);
        const row = document.createElement("tr");

        let statusClass = "status-good";
        if (status === "Warning") statusClass = "status-high";
        else if (status === "Moderate") statusClass = "status-warning";

        const values = [
            reading.time.toLocaleTimeString(),
            reading.aqi,
            reading.temperature + "°C",
            reading.ph,
            status
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 4) {
                cell.className = statusClass;
            }

            row.appendChild(cell);
        });

        body.appendChild(row);
    });
}

function drawChart() {
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    const pixelRatio = window.devicePixelRatio || 1;

    chart.width = width * pixelRatio;
    chart.height = height * pixelRatio;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const selected = $("chartSelect").value;

    const settings = {
        aqi: {
            title: "Air Quality History",
            subtitle: "Air Quality Index (AQI)",
            color: "#51e69a",
            min: 0,
            max: 250
        },
        temperature: {
            title: "Temperature History",
            subtitle: "Temperature in degrees Celsius",
            color: "#ffad66",
            min: 0,
            max: 45
        },
        ph: {
            title: "Water pH History",
            subtitle: "Simulated pH readings",
            color: "#55c9ff",
            min: 0,
            max: 14
        }
    };

    const config = settings[selected];

    $("chartTitle").textContent = config.title;
    $("chartSubtitle").textContent = config.subtitle;

    const left = 42;
    const right = width - 15;
    const top = 18;
    const bottom = height - 32;
    const plotHeight = bottom - top;
    const plotWidth = right - left;

    // Draw horizontal grid lines and labels.
    ctx.font = "11px Arial";
    ctx.textAlign = "right";
    ctx.fillStyle = "#9bb2a8";
    ctx.strokeStyle = "#294638";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
        const y = top + (plotHeight / 4) * i;
        const value = config.max - (config.max / 4) * i;

        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();

        ctx.fillText(
            selected === "temperature" ? value.toFixed(0) :
            selected === "ph" ? value.toFixed(1) :
            value.toFixed(0),
            left - 8,
            y + 4
        );
    }

    const values = history.slice(0, 20).reverse();

    if (values.length === 0) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#9bb2a8";
        ctx.fillText("Start the simulation to see chart data.", width / 2, height / 2);
        return;
    }

    const points = values.map((reading, index) => {
        const value = reading[selected];
        const x = values.length === 1
            ? left + plotWidth / 2
            : left + (plotWidth / (values.length - 1)) * index;

        const y = bottom - ((value - config.min) / (config.max - config.min)) * plotHeight;

        return { x, y };
    });

    // Draw the chart line.
    ctx.beginPath();
    ctx.strokeStyle = config.color;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";

    points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
    });

    ctx.stroke();

    // Draw data points.
    points.forEach(point => {
        ctx.beginPath();
        ctx.fillStyle = config.color;
        ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    // Show first and last time labels.
    ctx.fillStyle = "#9bb2a8";
    ctx.font = "10px Arial";
    ctx.textAlign = "left";
    ctx.fillText(values[0].time.toLocaleTimeString(), left, height - 8);

    ctx.textAlign = "right";
    ctx.fillText(values[values.length - 1].time.toLocaleTimeString(), right, height - 8);
}

function startSimulation() {
    if (timer !== null) return;

    addReading();
    timer = setInterval(addReading, 2500);

    $("startBtn").textContent = "▶ SIMULATION RUNNING";
}

function stopSimulation() {
    if (timer !== null) {
        clearInterval(timer);
        timer = null;
    }

    $("startBtn").textContent = "▶ START SIMULATION";
}

function analyzeData() {
    if (history.length === 0) {
        $("report").textContent = "No readings available. Start the simulation first.";
        return;
    }

    const average = (key) =>
        history.reduce((total, reading) => total + reading[key], 0) / history.length;

    const avgAqi = average("aqi").toFixed(1);
    const avgTemp = average("temperature").toFixed(1);
    const avgPh = average("ph").toFixed(1);

    const warningCount = history.filter(
        reading => getStatus(reading) === "Warning"
    ).length;

    $("report").textContent =
        `Demo analysis based on ${history.length} recorded readings. ` +
        `Average AQI: ${avgAqi}. ` +
        `Average temperature: ${avgTemp}°C. ` +
        `Average water pH: ${avgPh}. ` +
        `${warningCount} readings were marked as Warning by the demo rules. ` +
        `These are simulated results, not real environmental conclusions.`;
}

$("startBtn").addEventListener("click", startSimulation);
$("stopBtn").addEventListener("click", stopSimulation);
$("analyzeBtn").addEventListener("click", analyzeData);

$("chartSelect").addEventListener("change", drawChart);

$("clearHistory").addEventListener("click", () => {
    history = [];
    latest = null;

    stopSimulation();

    $("aqi").textContent = "--";
    $("temperature").textContent = "--°C";
    $("ph").textContent = "--";
    $("aqiStatus").textContent = "Waiting for simulation";
    $("alertCount").textContent = "0";

    $("alertsList").innerHTML = '<li class="empty">No alerts yet.</li>';
    $("report").textContent = "History cleared. Start the simulation to collect new demo readings.";

    renderHistory();
    drawChart();
});

window.addEventListener("resize", drawChart);

drawChart();