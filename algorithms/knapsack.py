# algorithms/knapsack.py
from .multistage import calculate_distance

def optimize_resource_allocation(relief_centers, affected_zones):
    """
    Uses a fractional knapsack algorithm to optimally allocate resources from
    relief centers to affected zones based on demand, priority, and availability.
    
    Args:
        relief_centers: List of relief centers with their coordinates and resources
        affected_zones: List of affected zones with their coordinates and demands
        
    Returns:
        tuple of (allocations, empty_centers, summary)
    """
    # Initialize allocation list and tracking variables
    allocations = []
    resource_types = ['food', 'water', 'medicine', 'shelter']
    
    # Create a deep copy of centers to track remaining resources
    centers_with_resources = []
    for center in relief_centers:
        centers_with_resources.append({
            'id': center['id'],
            'name': center['name'],
            'lat': center['lat'],
            'lng': center['lng'],
            'resources': {
                'food': center['food'],
                'water': center['water'],
                'medicine': center['medicine'],
                'shelter': center['shelter']
            }
        })
    
    # Process zones in order of priority
    priority_order = {'High': 0, 'Medium': 1, 'Low': 2}
    sorted_zones = sorted(affected_zones, key=lambda z: priority_order.get(z.get('priority', 'Low'), 3))
    
    # Track resource summary
    summary = []
    for resource in resource_types:
        summary.append({
            'resource': resource,
            'availableTotal': sum(center[resource] for center in relief_centers),
            'demandTotal': sum(zone[resource] for zone in affected_zones),
            'allocated': 0
        })
    
    # Process each zone based on priority
    for zone in sorted_zones:
        for resource in resource_types:
            remaining_demand = zone[resource]
            
            if remaining_demand <= 0:
                continue
                
            # Sort centers by distance for this zone
            sorted_centers = sorted(centers_with_resources, 
                                   key=lambda c: calculate_distance((zone['lat'], zone['lng']), (c['lat'], c['lng'])))
            
            # Try to fulfill demand from the nearest centers first
            for center in sorted_centers:
                if center['resources'][resource] <= 0:
                    continue
                
                # Calculate allocation based on availability
                allocation_amount = min(remaining_demand, center['resources'][resource])
                
                if allocation_amount > 0:
                    # Create allocation record
                    allocations.append({
                        'zoneId': zone['id'],
                        'centerId': center['id'],
                        'resource': resource,
                        'amount': allocation_amount
                    })
                    
                    # Update center's remaining resources
                    center['resources'][resource] -= allocation_amount
                    
                    # Update remaining demand
                    remaining_demand -= allocation_amount
                    
                    # Update summary statistics
                    for item in summary:
                        if item['resource'] == resource:
                            item['allocated'] += allocation_amount
                    
                    if remaining_demand <= 0:
                        break
    
    # Identify empty centers
    empty_centers = []
    for center in centers_with_resources:
        if all(center['resources'][r] == 0 for r in resource_types):
            empty_centers.append(center['id'])
    
    return allocations, empty_centers, summary