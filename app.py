from flask import Flask, request, jsonify, render_template, send_from_directory
import os
import json
from algorithms.multistage import compute_shortest_paths
from algorithms.knapsack import optimize_resource_allocation
from algorithms.tsp import optimize_delivery_routes

app = Flask(__name__, static_folder='.')

# Store data in memory
relief_centers = []
affected_zones = []

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/styles.css')
def styles():
    return send_from_directory('.', 'styles.css')

@app.route('/map.js')
def map_js():
    return send_from_directory('.', 'map.js')

@app.route('/ui.js')
def ui_js():
    return send_from_directory('.', 'ui.js')

@app.route('/api.js')
def api_js():
    return send_from_directory('.', 'api.js')

@app.route('/compute_shortest_paths', methods=['POST'])
def shortest_paths():
    global relief_centers, affected_zones
    
    data = request.json
    relief_centers = data.get('reliefCenters', [])
    affected_zones = data.get('affectedZones', [])
    
    # Compute shortest paths using multistage graph algorithm
    paths = compute_shortest_paths(relief_centers, affected_zones)
    
    return jsonify({
        'paths': paths
    })

@app.route('/optimize_delivery', methods=['POST'])
def optimize_delivery():
    global relief_centers, affected_zones
    
    data = request.json
    relief_centers = data.get('reliefCenters', [])
    affected_zones = data.get('affectedZones', [])
    
    # Step 1: Allocate resources using knapsack algorithm
    allocations, empty_centers, summary = optimize_resource_allocation(relief_centers, affected_zones)
    
    # Step 2: Find optimal delivery routes using TSP
    routes = optimize_delivery_routes(relief_centers, affected_zones, allocations)
    
    return jsonify({
        'allocations': allocations,
        'emptyCenters': empty_centers,
        'summary': summary,
        'routes': routes
    })

@app.route('/clear', methods=['POST'])
def clear():
    global relief_centers, affected_zones
    relief_centers = []
    affected_zones = []
    return jsonify({'status': 'success'})

if __name__ == '__main__':
    # Create algorithms directory if it doesn't exist
    if not os.path.exists('algorithms'):
        os.makedirs('algorithms')
        # Create an empty __init__.py file in the algorithms directory
        with open('algorithms/__init__.py', 'w') as f:
            pass
            
    app.run(debug=True)