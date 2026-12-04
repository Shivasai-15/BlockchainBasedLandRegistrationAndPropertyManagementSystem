from collections.abc import Sequence


def utm_srid_for_polygon(rings: Sequence[Sequence[Sequence[float]]]) -> int:
    outer_ring = rings[0]
    longitudes = [position[0] for position in outer_ring[:-1]]
    latitudes = [position[1] for position in outer_ring[:-1]]
    center_longitude = (min(longitudes) + max(longitudes)) / 2
    center_latitude = (min(latitudes) + max(latitudes)) / 2
    zone = min(60, max(1, int((center_longitude + 180) // 6) + 1))
    return (32600 if center_latitude >= 0 else 32700) + zone
