// Map initialization and interaction logic
let map;
let reliefCenters = [];
let affectedZones = [];
let paths = [];

// Custom icons
const reliefCenterIcon = L.divIcon({
    className: 'relief-center-marker',
    iconSize: [12, 12]
});

const affectedZoneIcon = L.divIcon({
    className: 'affected-zone-marker',
    iconSize: [12, 12]
});

// Priority colors
const priorityColors = {
    'High': '#f44336',
    'Medium': '#ff9800',
    'Low': '#4caf50'
};

document.addEventListener('DOMContentLoaded', initMap);

function initMap() {
    // Initialize map centered on Coimbatore
    map = L.map('map').setView([11.0168, 76.9558], 13);
    
    // Add light tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19
    }).addTo(map);
    
    // Setup map click event
    map.on('click', handleMapClick);
}

// Mode tracking
let currentMode = null;

function handleMapClick(e) {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;
    
    if (currentMode === 'addReliefCenter') {
        document.getElementById('rc-lat').value = lat;
        document.getElementById('rc-lng').value = lng;
        showModal('relief-center-modal');
    } else if (currentMode === 'addAffectedZone') {
        document.getElementById('az-lat').value = lat;
        document.getElementById('az-lng').value = lng;
        showModal('affected-zone-modal');
    }
}

function setMode(mode) {
    currentMode = mode;
    updateMapCursor();
}

function updateMapCursor() {
    if (currentMode) {
        document.getElementById('map').style.cursor = 'crosshair';
    } else {
        document.getElementById('map').style.cursor = '';
    }
}

function addReliefCenter(center) {
    const marker = L.marker([center.lat, center.lng], {
        icon: reliefCenterIcon,
        title: center.name
    }).addTo(map);
    
    marker.bindPopup(`
        <strong>${center.name}</strong><br>
        Food: ${center.food}<br>
        Water: ${center.water}<br>
        Medicine: ${center.medicine}<br>
        Shelter: ${center.shelter}
    `);
    
    center.marker = marker;
    reliefCenters.push(center);
}

function addAffectedZone(zone) {
    const marker = L.marker([zone.lat, zone.lng], {
        icon: affectedZoneIcon,
        title: zone.name
    }).addTo(map);
    
    marker.bindPopup(`
        <strong>${zone.name}</strong><br>
        Priority: <span style="color:${priorityColors[zone.priority]}">${zone.priority}</span><br>
        Food needed: ${zone.food}<br>
        Water needed: ${zone.water}<br>
        Medicine needed: ${zone.medicine}<br>
        Shelter needed: ${zone.shelter}
    `);
    
    zone.marker = marker;
    affectedZones.push(zone);
}

function drawPath(from, to, color = '#00a8ff', weight = 3, opacity = 0.7) {
    const path = L.polyline(
        [[from.lat, from.lng], [to.lat, to.lng]],
        {color: color, weight: weight, opacity: opacity}
    ).addTo(map);
    
    paths.push(path);
    return path;
}

function clearPaths() {
    paths.forEach(path => map.removeLayer(path));
    paths = [];
}

function clearMap() {
    // Clear relief centers
    reliefCenters.forEach(center => map.removeLayer(center.marker));
    reliefCenters = [];
    
    // Clear affected zones
    affectedZones.forEach(zone => map.removeLayer(zone.marker));
    affectedZones = [];
    
    // Clear paths
    clearPaths();
    
    // Clear results panel
    document.getElementById('results-content').innerHTML = '';
    
    // Reset mode
    currentMode = null;
    updateMapCursor();
}

function calculateDistance(point1, point2) {
    // Convert latitude and longitude from degrees to radians
    const lat1 = point1.lat * Math.PI / 180;
    const lon1 = point1.lng * Math.PI / 180;
    const lat2 = point2.lat * Math.PI / 180;
    const lon2 = point2.lng * Math.PI / 180;
    
    // Haversine formula
    const dlon = lon2 - lon1;
    const dlat = lat2 - lat1;
    const a = Math.sin(dlat/2)**2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dlon/2)**2;
    const c = 2 * Math.asin(Math.sqrt(a));
    
    // Radius of earth in kilometers
    const r = 6371;
    
    // Calculate distance
    return c * r;
}