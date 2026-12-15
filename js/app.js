// Biliran Province Hazard & Evacuation WebGIS
// Center map on Biliran Island, Eastern Visayas, Philippines
const BILIRAN_CENTER = [11.5833, 124.4667];
const DEFAULT_ZOOM = 11;

const map = L.map("map", {
  center: BILIRAN_CENTER,
  zoom: DEFAULT_ZOOM,
  zoomControl: true
});

// Basemaps
const darkBasemap = L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    maxZoom: 19
  }
);

const osmStreet = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
  }
);

const esriSatellite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    maxZoom: 18
  }
);

const openTopo = L.tileLayer(
  "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  {
    attribution: "Map data: &copy; OpenStreetMap, SRTM | Style: &copy; OpenTopoMap",
    maxZoom: 17
  }
);

darkBasemap.addTo(map);

L.control.layers(
  {
    "Dark Tactical Map": darkBasemap,
    "OpenStreetMap": osmStreet,
    "Satellite Imagery": esriSatellite,
    "Topographic (Elevation)": openTopo
  },
  null,
  { position: "topright" }
).addTo(map);

// Layer Groups
const evacLayer = L.layerGroup().addTo(map);
const landslideLayer = L.layerGroup().addTo(map);
const floodLayer = L.layerGroup().addTo(map);
const surgeLayer = L.layerGroup().addTo(map);
const bufferLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);

let allFeatures = [];
let markerIndex = {};

// Color & Styling Helper
function getFeatureStyle(props) {
  if (props.category === "Evacuation Center") {
    return { color: "#10b981", pillClass: "evac", label: "Safe Shelter" };
  }
  switch (props.hazard_type) {
    case "Landslide":
      return { color: "#f59e0b", pillClass: "landslide", label: "Landslide" };
    case "Flood":
      return { color: "#3b82f6", pillClass: "flood", label: "Flood" };
    case "Storm Surge":
      return { color: "#ef4444", pillClass: "surge", label: "Storm Surge" };
    default:
      return { color: "#94a3b8", pillClass: "evac", label: props.hazard_type };
  }
}

// Haversine Distance (km)
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Load GeoJSON Data
fetch("data/biliran_hazards_evac.geojson")
  .then((res) => res.json())
  .then((geojson) => {
    allFeatures = geojson.features;
    populateHazardDropdown(allFeatures);
    renderMapAndUI();
  })
  .catch((err) => {
    console.error("Error loading GeoJSON:", err);
    alert("Failed to load Biliran GeoJSON dataset. Ensure you are running via a local server or GitHub Pages.");
  });

function populateHazardDropdown(features) {
  const select = document.getElementById("hazard-select");
  features
    .filter((f) => f.properties.category === "Hazard Zone")
    .forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.properties.site_id;
      opt.textContent = `${f.properties.name} (${f.properties.municipality} - ${f.properties.hazard_type})`;
      select.appendChild(opt);
    });
}

function renderMapAndUI() {
  evacLayer.clearLayers();
  landslideLayer.clearLayers();
  floodLayer.clearLayers();
  surgeLayer.clearLayers();
  bufferLayer.clearLayers();
  markerIndex = {};

  const searchTerm = document.getElementById("search-input").value.trim().toLowerCase();
  const muniFilter = document.getElementById("municipality-filter").value;

  const showEvac = document.getElementById("toggle-evac").checked;
  const showLandslide = document.getElementById("toggle-landslide").checked;
  const showFlood = document.getElementById("toggle-flood").checked;
  const showSurge = document.getElementById("toggle-surge").checked;
  const showBuffers = document.getElementById("toggle-buffers").checked;

  let shelterCount = 0;
  let totalCapacity = 0;
  let hazardCount = 0;
  let totalExposed = 0;

  const siteListEl = document.getElementById("site-list");
  siteListEl.innerHTML = "";
  let visibleCounter = 0;

  allFeatures.forEach((feature) => {
    const props = feature.properties;
    const [lon, lat] = feature.geometry.coordinates;

    // Municipality filter
    if (muniFilter !== "ALL" && props.municipality !== muniFilter) return;

    // Text search filter
    const searchable = `${props.name} ${props.municipality} ${props.barangay} ${props.hazard_type}`.toLowerCase();
    if (searchTerm && !searchable.includes(searchTerm)) return;

    // Category visibility check
    const isEvac = props.category === "Evacuation Center";
    if (isEvac && !showEvac) return;
    if (!isEvac && props.hazard_type === "Landslide" && !showLandslide) return;
    if (!isEvac && props.hazard_type === "Flood" && !showFlood) return;
    if (!isEvac && props.hazard_type === "Storm Surge" && !showSurge) return;

    visibleCounter++;
    const style = getFeatureStyle(props);

    if (isEvac) {
      shelterCount++;
      totalCapacity += props.capacity_or_pop;
    } else {
      hazardCount++;
      totalExposed += props.capacity_or_pop;
    }

    // Create CircleMarker
    const marker = L.circleMarker([lat, lon], {
      radius: isEvac ? 9 : 10,
      fillColor: style.color,
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9
    });

    const metricLabel = isEvac
      ? `<strong>Shelter Capacity:</strong> ${props.capacity_or_pop.toLocaleString()} persons`
      : `<strong>Est. Exposed Pop.:</strong> ${props.capacity_or_pop.toLocaleString()} residents`;

    const actionButton = !isEvac
      ? `<button class="popup-btn" onclick="findNearestEvac('${props.site_id}')">Find Nearest Evacuation Center</button>`
      : "";

    const popupHtml = `
      <div class="popup-card">
        <h3>${props.name}</h3>
        <p><strong>Location:</strong> Brgy. ${props.barangay}, ${props.municipality}</p>
        <p><strong>Type:</strong> ${props.category} (${props.hazard_type})</p>
        <p><strong>Risk Level:</strong> ${props.risk_level} • <strong>Elev:</strong> ${props.elevation_m}m ASL</p>
        <p>${metricLabel}</p>
        <p><strong>Status:</strong> ${props.status}</p>
        <p style="margin-top:4px; font-style:italic; color:#94a3b8;">${props.notes}</p>
        ${actionButton}
      </div>
    `;

    marker.bindPopup(popupHtml);
    markerIndex[props.site_id] = marker;

    if (isEvac) {
      marker.addTo(evacLayer);
    } else {
      if (props.hazard_type === "Landslide") marker.addTo(landslideLayer);
      if (props.hazard_type === "Flood") marker.addTo(floodLayer);
      if (props.hazard_type === "Storm Surge") marker.addTo(surgeLayer);

      // Add 1.5km hazard buffer circle
      if (showBuffers) {
        L.circle([lat, lon], {
          radius: 1500,
          color: style.color,
          fillColor: style.color,
          fillOpacity: 0.14,
          weight: 1,
          dashArray: "4 4"
        }).addTo(bufferLayer);
      }
    }

    // Populate Sidebar Directory Item
    const li = document.createElement("li");
    li.className = "site-item";
    li.innerHTML = `
      <div class="site-item-title">
        <span>${props.name}</span>
        <span class="pill ${style.pillClass}">${style.label}</span>
      </div>
      <div class="site-item-meta">Brgy. ${props.barangay}, ${props.municipality} • Elev: ${props.elevation_m}m</div>
    `;
    li.addEventListener("click", () => {
      map.setView([lat, lon], 14);
      marker.openPopup();
    });
    siteListEl.appendChild(li);
  });

  // Update KPIs
  document.getElementById("kpi-shelters").textContent = shelterCount;
  document.getElementById("kpi-capacity").textContent = `${totalCapacity.toLocaleString()} max capacity`;
  document.getElementById("kpi-hazards").textContent = hazardCount;
  document.getElementById("kpi-exposed").textContent = `${totalExposed.toLocaleString()} exposed pop.`;
  document.getElementById("visible-count").textContent = visibleCounter;
}

// Find Nearest Evacuation Center from a Hazard Zone
window.findNearestEvac = function (hazardId) {
  routeLayer.clearLayers();
  const resultBox = document.getElementById("nearest-result");
  const hazardSelect = document.getElementById("hazard-select");
  hazardSelect.value = hazardId;

  const hazard = allFeatures.find((f) => f.properties.site_id === hazardId);
  if (!hazard) {
    resultBox.classList.add("hidden");
    return;
  }

  const [hLon, hLat] = hazard.geometry.coordinates;
  const shelters = allFeatures.filter((f) => f.properties.category === "Evacuation Center");

  let nearest = null;
  let minDist = Infinity;

  shelters.forEach((s) => {
    const [sLon, sLat] = s.geometry.coordinates;
    const dist = calculateDistanceKm(hLat, hLon, sLat, sLon);
    if (dist < minDist) {
      minDist = dist;
      nearest = s;
    }
  });

  if (nearest) {
    const [nLon, nLat] = nearest.geometry.coordinates;
    const estWalkMins = Math.round((minDist / 4.5) * 60);

    // Draw evacuation vector line
    const routeLine = L.polyline(
      [
        [hLat, hLon],
        [nLat, nLon]
      ],
      {
        color: "#38bdf8",
        weight: 4,
        dashArray: "8, 8"
      }
    ).addTo(routeLayer);

    map.fitBounds(routeLine.getBounds(), { padding: [60, 60] });

    resultBox.classList.remove("hidden");
    resultBox.innerHTML = `
      <strong>Origin:</strong> ${hazard.properties.name}<br/>
      <strong>Nearest Safe Shelter:</strong> ${nearest.properties.name} (${nearest.properties.municipality})<br/>
      <strong>Straight-Line Distance:</strong> ${minDist.toFixed(2)} km (~${estWalkMins} min walk)<br/>
      <strong>Shelter Capacity:</strong> ${nearest.properties.capacity_or_pop.toLocaleString()} persons
    `;
  }
};

// Event Listeners
document.getElementById("search-input").addEventListener("input", renderMapAndUI);
document.getElementById("municipality-filter").addEventListener("change", renderMapAndUI);
document.getElementById("toggle-evac").addEventListener("change", renderMapAndUI);
document.getElementById("toggle-landslide").addEventListener("change", renderMapAndUI);
document.getElementById("toggle-flood").addEventListener("change", renderMapAndUI);
document.getElementById("toggle-surge").addEventListener("change", renderMapAndUI);
document.getElementById("toggle-buffers").addEventListener("change", renderMapAndUI);

document.getElementById("hazard-select").addEventListener("change", (e) => {
  if (e.target.value) {
    window.findNearestEvac(e.target.value);
  } else {
    routeLayer.clearLayers();
    document.getElementById("nearest-result").classList.add("hidden");
  }
});

// Mobile Drawer Toggle
document.getElementById("mobile-toggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
