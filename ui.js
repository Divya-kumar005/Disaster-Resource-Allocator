// UI logic for modals, forms, and buttons
document.addEventListener('DOMContentLoaded', function() {
    // Button event listeners
    document.getElementById('add-relief-center').addEventListener('click', function() {
        setMode('addReliefCenter');
    });
    
    document.getElementById('add-affected-zone').addEventListener('click', function() {
        setMode('addAffectedZone');
    });
    
    document.getElementById('shortest-path').addEventListener('click', computeShortestPaths);
    document.getElementById('optimize-delivery').addEventListener('click', optimizeDelivery);
    document.getElementById('clear-map').addEventListener('click', clearMap);
    
    // Modal close buttons
    document.querySelectorAll('.close').forEach(function(closeBtn) {
        closeBtn.addEventListener('click', function() {
            hideModals();
            setMode(null);
        });
    });
    
    // Form submissions
    document.getElementById('relief-center-form').addEventListener('submit', function(e) {
        e.preventDefault();
        submitReliefCenterForm();
    });
    
    document.getElementById('affected-zone-form').addEventListener('submit', function(e) {
        e.preventDefault();
        submitAffectedZoneForm();
    });
    
    // Results panel collapse
    document.getElementById('collapse-results').addEventListener('click', toggleResultsPanel);
    
    // Close modals when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            hideModals();
            setMode(null);
        }
    });
});

function showModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function hideModals() {
    document.querySelectorAll('.modal').forEach(function(modal) {
        modal.style.display = 'none';
    });
}

function submitReliefCenterForm() {
    const center = {
        name: document.getElementById('rc-name').value,
        food: parseInt(document.getElementById('rc-food').value),
        water: parseInt(document.getElementById('rc-water').value),
        medicine: parseInt(document.getElementById('rc-medicine').value),
        shelter: parseInt(document.getElementById('rc-shelter').value),
        lat: parseFloat(document.getElementById('rc-lat').value),
        lng: parseFloat(document.getElementById('rc-lng').value),
        id: 'rc-' + Date.now()
    };
    
    addReliefCenter(center);
    hideModals();
    setMode(null);
    resetForm('relief-center-form');
}

function submitAffectedZoneForm() {
    const zone = {
        name: document.getElementById('az-name').value,
        food: parseInt(document.getElementById('az-food').value),
        water: parseInt(document.getElementById('az-water').value),
        medicine: parseInt(document.getElementById('az-medicine').value),
        shelter: parseInt(document.getElementById('az-shelter').value),
        priority: document.getElementById('az-priority').value,
        lat: parseFloat(document.getElementById('az-lat').value),
        lng: parseFloat(document.getElementById('az-lng').value),
        id: 'az-' + Date.now()
    };
    
    addAffectedZone(zone);
    hideModals();
    setMode(null);
    resetForm('affected-zone-form');
}

function resetForm(formId) {
    document.getElementById(formId).reset();
}

function toggleResultsPanel() {
    const panel = document.getElementById('results-panel');
    const button = document.getElementById('collapse-results');
    
    if (panel.style.maxHeight === '40px' || panel.offsetHeight < 50) {
        panel.style.maxHeight = '300px';
        button.innerText = '↑';
    } else {
        panel.style.maxHeight = '40px';
        button.innerText = '↓';
    }
}

function computeShortestPaths() {
    if (reliefCenters.length === 0 || affectedZones.length === 0) {
        showErrorMessage('You need at least one relief center and one affected zone.');
        return;
    }
    
    // Send data to server
    const data = {
        reliefCenters: reliefCenters.map(sanitizeObjectForJSON),
        affectedZones: affectedZones.map(sanitizeObjectForJSON)
    };
    
    fetchFromAPI('/compute_shortest_paths', data, handleShortestPathResult);
}

function optimizeDelivery() {
    if (reliefCenters.length === 0 || affectedZones.length === 0) {
        showErrorMessage('You need at least one relief center and one affected zone.');
        return;
    }
    
    // Send data to server
    const data = {
        reliefCenters: reliefCenters.map(sanitizeObjectForJSON),
        affectedZones: affectedZones.map(sanitizeObjectForJSON)
    };
    
    fetchFromAPI('/optimize_delivery', data, handleOptimizeDeliveryResult);
}

function handleShortestPathResult(result) {
    clearPaths();
    
    const resultsContent = document.getElementById('results-content');
    let html = '<h3>Shortest Paths</h3>';
    
    html += '<table><thead><tr><th>Zone</th><th>Nearest Center</th><th>Distance (km)</th></tr></thead><tbody>';
    
    result.paths.forEach(path => {
        // Find the objects by ID
        const zone = affectedZones.find(z => z.id === path.zoneId);
        const center = reliefCenters.find(c => c.id === path.centerId);
        
        if (zone && center) {
            // Draw path on map
            const pathLine = drawPath(zone, center, getPriorityColor(zone.priority));
            
            // Add to table
            html += `
                <tr>
                    <td>${zone.name}</td>
                    <td>${center.name}</td>
                    <td>${path.distance.toFixed(2)} km</td>
                </tr>
            `;
        }
    });
    
    html += '</tbody></table>';
    resultsContent.innerHTML = html;
}

function handleOptimizeDeliveryResult(result) {
    clearPaths();
    
    const resultsContent = document.getElementById('results-content');
    let html = '<h3>Resource Allocation</h3>';
    
    // Allocations table
    html += '<table><thead><tr><th>Zone</th><th>Priority</th><th>Center</th><th>Resource</th><th>Amount</th></tr></thead><tbody>';
    
    result.allocations.forEach(allocation => {
        const zone = affectedZones.find(z => z.id === allocation.zoneId);
        const center = reliefCenters.find(c => c.id === allocation.centerId);
        
        if (zone && center) {
            const priorityClass = `priority-${zone.priority.toLowerCase()}`;
            
            html += `
                <tr>
                    <td>${zone.name}</td>
                    <td class="${priorityClass}">${zone.priority}</td>
                    <td>${center.name}</td>
                    <td>${allocation.resource}</td>
                    <td>${allocation.amount}</td>
                </tr>
            `;
            
            // Draw path
            drawPath(center, zone, getPriorityColor(zone.priority));
        }
    });
    
    html += '</tbody></table>';
    
    // Fulfillment summary
    html += '<div class="summary-section">';
    html += '<h3>Fulfillment Summary</h3>';
    html += '<table><thead><tr><th>Resource</th><th>Total Available</th><th>Total Demand</th><th>Allocated</th><th>Fulfillment %</th></tr></thead><tbody>';
    
    result.summary.forEach(item => {
        const fulfillmentPercent = (item.demandTotal > 0) ? ((item.allocated / item.demandTotal) * 100).toFixed(1) : 100;
        
        html += `
            <tr>
                <td>${item.resource}</td>
                <td>${item.availableTotal}</td>
                <td>${item.demandTotal}</td>
                <td>${item.allocated}</td>
                <td>${fulfillmentPercent}%</td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    html += '</div>';
    
    // Empty centers alerts
    if (result.emptyCenters && result.emptyCenters.length > 0) {
        html += '<div class="summary-section">';
        html += '<h3>Empty Centers</h3>';
        
        result.emptyCenters.forEach(centerId => {
            const center = reliefCenters.find(c => c.id === centerId);
            if (center) {
                html += `<div class="alert">Relief Center "${center.name}" is empty.</div>`;
            }
        });
        
        html += '</div>';
    }
    
    // Delivery Routes
    if (result.routes && result.routes.length > 0) {
        html += '<div class="summary-section">';
        html += '<h3>Delivery Routes</h3>';
        
        result.routes.forEach((route, index) => {
            html += `<p><strong>Route ${index + 1}:</strong> `;
            
            route.forEach((pointId, idx) => {
                const isCenter = pointId.startsWith('rc-');
                const point = isCenter ? 
                    reliefCenters.find(c => c.id === pointId) : 
                    affectedZones.find(z => z.id === pointId);
                
                if (point) {
                    html += point.name;
                    if (idx < route.length - 1) html += ' → ';
                }
            });
            
            html += '</p>';
        });
        
        html += '</div>';
    }
    
    resultsContent.innerHTML = html;
}

function showErrorMessage(message) {
    const resultsContent = document.getElementById('results-content');
    resultsContent.innerHTML = `<div class="alert">${message}</div>`;
}

function getPriorityColor(priority) {
    return priorityColors[priority] || '#00a8ff';
}

// Helper function to sanitize objects before sending to API
function sanitizeObjectForJSON(obj) {
    // Create a copy without marker property
    const sanitized = {...obj};
    delete sanitized.marker;
    return sanitized;
}