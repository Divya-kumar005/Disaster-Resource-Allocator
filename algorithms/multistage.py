# algorithms/multistage.py
import math

def compute_shortest_paths(relief_centers, affected_zones):
    """
    Implements a multistage graph algorithm to find the shortest path 
    from each affected zone to the nearest relief center.
    
    Args:
        relief_centers: List of relief centers with their coordinates and resources
        affected_zones: List of affected zones with their coordinates and demands
        
    Returns:
        List of paths with zoneId, centerId, and distance
    """
    paths = []
    
    # Process zones in order of priority (High → Medium → Low)
    priority_order = {'High': 0, 'Medium': 1, 'Low': 2}
    sorted_zones = sorted(affected_zones, key=lambda z: priority_order.get(z.get('priority', 'Low'), 3))
    
    for zone in sorted_zones:
        nearest_center = None
        min_distance = float('inf')
        
        for center in relief_centers:
            # Calculate Haversine distance between zone and center
            distance = calculate_distance(
                (zone['lat'], zone['lng']),
                (center['lat'], center['lng'])
            )
            
            if distance < min_distance:
                min_distance = distance
                nearest_center = center
        
        if nearest_center:
            paths.append({
                'zoneId': zone['id'],
                'centerId': nearest_center['id'],
                'distance': min_distance
            })
    
    return paths

def calculate_distance(point1, point2):
    """
    Calculate the Haversine distance between two points on the Earth's surface.
    
    Args:
        point1: Tuple of (latitude, longitude) for the first point
        point2: Tuple of (latitude, longitude) for the second point
        
    Returns:
        Distance in kilometers
    """
    # Earth's radius in kilometers
    radius = 6371.0
    
    lat1, lon1 = math.radians(point1[0]), math.radians(point1[1])
    lat2, lon2 = math.radians(point2[0]), math.radians(point2[1])
    
    # Differences in coordinates
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    # Haversine formula
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    distance = radius * c
    
    return distance