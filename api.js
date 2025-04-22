// API integration for communicating with the backend
function fetchFromAPI(endpoint, data, successCallback) {
    // Update results panel to show loading state
    const resultsContent = document.getElementById('results-content');
    resultsContent.innerHTML = '<p>Processing request...</p>';
    
    fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        successCallback(data);
    })
    .catch(error => {
        console.error('Error:', error);
        resultsContent.innerHTML = `<div class="alert">Error: ${error.message}</div>`;
    });
}

// Functions for specific API endpoints

// Clear map data from server
function clearMapData() {
    fetch('/clear', {
        method: 'POST',
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to clear data on server');
        }
    })
    .catch(error => {
        console.error('Error:', error);
    });
}