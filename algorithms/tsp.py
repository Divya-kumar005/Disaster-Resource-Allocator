# algorithms/tsp.py
from .multistage import calculate_distance
import itertools

def optimize_delivery_routes(relief_centers, affected_zones, allocations):
    """
    Uses the Traveling Salesman Problem (TSP) algorithm to find optimal
    delivery routes from relief centers to affected zones.
    
    Args:
        relief_centers: List of relief centers with their coordinates
        affected_zones: List of affected zones with their coordinates
        allocations: List of resource allocations from centers to zones
        
    Returns:
        List of optimized routes as sequences of location IDs
    """
    routes = []
    
    # Group allocations by center
    center_allocations = {}
    for allocation in allocations:
        center_id = allocation['centerId']
        zone_id = allocation['zoneId']
        
        if center_id not in center_allocations:
            center_allocations[center_id] = set()
        
        center_allocations[center_id].add(zone_id)
    
    # For each center with allocations, find optimal TSP route
    for center_id, zone_ids in center_allocations.items():
        center = next((c for c in relief_centers if c['id'] == center_id), None)
        if not center:
            continue
            
        # List of all locations in this route (center + allocated zones)
        locations = [center]
        for zone_id in zone_ids:
            zone = next((z for z in affected_zones if z['id'] == zone_id), None)
            if zone:
                locations.append(zone)
        
        # Skip if only the center (no allocations)
        if len(locations) <= 1:
            continue
            
        # Create distance matrix
        n = len(locations)
        distance_matrix = [[0] * n for _ in range(n)]
        
        for i in range(n):
            for j in range(n):
                if i != j:
                    distance_matrix[i][j] = calculate_distance(
                        (locations[i]['lat'], locations[i]['lng']),
                        (locations[j]['lat'], locations[j]['lng'])
                    )
        
        # Solve TSP for this route
        if n <= 10:  # For small instances, use exact algorithm
            optimal_route = solve_tsp_exact(distance_matrix)
        else:  # For larger instances, use a heuristic
            optimal_route = solve_tsp_nearest_neighbor(distance_matrix)
            
        # Convert route indices to location IDs
        route_ids = [locations[i]['id'] for i in optimal_route]
        
        # Ensure route starts with the relief center
        if route_ids[0] != center_id:
            center_index = route_ids.index(center_id)
            route_ids = route_ids[center_index:] + route_ids[:center_index]
        
        routes.append(route_ids)
    
    return routes

def solve_tsp_exact(distance_matrix):
    """
    Solves the TSP using an exact algorithm (brute force).
    Only suitable for small instances (n <= 10).
    
    Args:
        distance_matrix: A 2D array of distances between locations
        
    Returns:
        An optimal route as a list of indices
    """
    n = len(distance_matrix)
    if n <= 1:
        return [0]
        
    # Start from node 0 (relief center)
    start = 0
    cities = list(range(1, n))  # Skip starting city
    
    min_dist = float('inf')
    best_route = None
    
    # Try all permutations of cities (excluding start)
    for perm in itertools.permutations(cities):
        route = [start] + list(perm) + [start]  # Complete the cycle
        
        # Calculate total distance
        dist = sum(distance_matrix[route[i]][route[i+1]] for i in range(len(route)-1))
        
        if dist < min_dist:
            min_dist = dist
            best_route = route[:-1]  # Remove the last return to start for our purposes
    
    return best_route

def solve_tsp_nearest_neighbor(distance_matrix):
    """
    Solves the TSP using the nearest neighbor heuristic.
    Suitable for larger instances but doesn't guarantee optimality.
    
    Args:
        distance_matrix: A 2D array of distances between locations
        
    Returns:
        A route as a list of indices
    """
    n = len(distance_matrix)
    if n <= 1:
        return [0]
        
    # Start from node 0 (relief center)
    start = 0
    unvisited = set(range(1, n))  # All cities except start
    route = [start]
    
    current = start
    while unvisited:
        # Find the nearest unvisited city
        next_city = min(unvisited, key=lambda city: distance_matrix[current][city])
        route.append(next_city)
        unvisited.remove(next_city)
        current = next_city
    
    return route