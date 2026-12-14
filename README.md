# Biliran Province Hazard & Evacuation WebGIS

An interactive, open-source WebGIS application built with **HTML5, CSS3, Vanilla JavaScript, and Leaflet.js** for disaster risk reduction and management (DRRM) in **Biliran Province, Region VIII (Eastern Visayas), Philippines**.

## Project Structure

```text
biliran-webgis/
├── index.html                        # Main WebGIS layout & UI controls
├── css/
│   └── style.css                     # Responsive dark-mode GIS dashboard styling
├── js/
│   └── app.js                        # Leaflet map logic, filtering & nearest-shelter routing
├── data/
│   ├── biliran_hazards_evac.csv      # Raw tabular spatial dataset (20 sites across Biliran)
│   └── biliran_hazards_evac.geojson  # Converted GeoJSON FeatureCollection for Leaflet
└── README.md                         # Documentation & GitHub Pages deployment guide
```

## Key Features

1. **Multi-Layer Hazard & Shelter Visualization**: Maps 9 designated Evacuation Centers and 11 high/moderate-risk Landslide, Flood, and Storm Surge zones across Naval, Almeria, Kawayan, Culaba, Caibiran, Cabucgayan, and Biliran town [cite: 1.1.3, 1.1.4, 1.2.2, 1.2.5].
2. **1.5 km Hazard Impact Buffers**: Visualizes spatial buffer radii around active hazard sites.
3. **Nearest Safe Shelter Calculator**: Computes Haversine distance and estimated walking time from any selected hazard zone to the nearest evacuation center and renders an evacuation vector line.
4. **Interactive Filtering & Basemap Switcher**: Filter by municipality, hazard category, or keyword search, and switch between Dark Tactical, OpenStreetMap, Esri Satellite, and OpenTopoMap elevation basemaps.

## Deploying to GitHub Pages

1. Create a new public repository on GitHub (e.g., `biliran-hazard-webgis`).
2. Upload the contents of the `biliran-webgis/` folder to the root of your repository.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
5. Your WebGIS will be live at `https://<your-username>.github.io/biliran-hazard-webgis/`.
