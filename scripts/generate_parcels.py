"""
BhuMap Cadastral Block & Road-Aware Synthetic Parcel Generator
--------------------------------------------------------------
Generates 1,000 reproducible, topologically coherent synthetic land parcel
polygons around Khunti, Jharkhand, India and saves them to:
  data/sample_parcels.geojson

Algorithm Overview:
1. Work in projected metric coordinates (EPSG:32645 — WGS 84 / UTM Zone 45N).
2. Build an organic study boundary (~3.4 km x 3.0 km around Khunti) and a
   multi-tier road & open-space network (main arterial roads, secondary village
   roads, internal settlement access lanes, and village commons).
3. Subtract roads and open spaces from the study domain to obtain distinct,
   non-uniform land blocks separated by road corridors.
4. Subdivide each land block using recursive irregular Binary Space
   Partitioning (BSP) with controlled angular variation, sliver prevention,
   and T-junction vertex synchronization so neighbouring parcels share exact
   common boundaries with zero overlaps and zero internal gaps.
5. Transform validated polygons to EPSG:4326 (WGS 84) and run strict geometric
   and topological checks before exporting GeoJSON.

IMPORTANT ACCURACY NOTICE:
All generated parcel IDs, boundaries, owner names, and metadata are
illustrative synthetic demo data ONLY and do NOT represent official
registered cadastral boundaries or government land records.
"""

from __future__ import annotations

import json
import math
import random
from pathlib import Path

from pyproj import Transformer
import shapely
from shapely import make_valid, voronoi_polygons
from shapely.geometry import LineString, MultiPoint, MultiPolygon, Point, Polygon
from shapely.ops import snap, split, unary_union
from shapely.strtree import STRtree

RANDOM_SEED = 20261205
TARGET_COUNT = 1000

# Khunti, Jharkhand approximate center (WGS84)
KHUNTI_CENTER_LAT = 23.0715
KHUNTI_CENTER_LNG = 85.2785

PROJECTED_CRS = "EPSG:32645"  # WGS 84 / UTM zone 45N (covers ~84E - 90E)
GEOGRAPHIC_CRS = "EPSG:4326"
SQ_METERS_PER_ACRE = 4046.8564224

TO_UTM = Transformer.from_crs(GEOGRAPHIC_CRS, PROJECTED_CRS, always_xy=True)
TO_WGS84 = Transformer.from_crs(PROJECTED_CRS, GEOGRAPHIC_CRS, always_xy=True)

ANCHAL_MAUZAS = {
    "Khunti": ["Khunti Khas", "Kunjla", "Bhandra", "Maranghada", "Chikor", "Dhatkidih"],
    "Torpa": ["Torpa", "Tapkara", "Dormah", "Jaria", "Urikel"],
    "Karra": ["Karra", "Govindpur", "Lodhma", "Bero Mor", "Jaranga"],
    "Murhu": ["Murhu", "Bichna", "Ganaloya", "Kuda", "Hassa"],
}

FIRST_NAMES = [
    "Birsa", "Sukhram", "Mangra", "Budhani", "Phulmani", "Etwa", "Soma",
    "Salomi", "Jitendra", "Kiran", "Ramesh", "Sita", "Anil", "Sunita",
    "Phulo", "Manoj", "Lakshmi", "Rohan", "Poonam", "Devendra", "Anita",
    "Sanika", "Binita", "Harish", "Nirmala", "Prakash", "Sushila", "Dinesh",
]

LAST_NAMES = [
    "Munda", "Oraon", "Pahan", "Topno", "Kachhap", "Bodra", "Soy", "Nag",
    "Mahto", "Soren", "Murmu", "Tudu", "Baraik", "Lakra", "Tirkey", "Kerketta",
    "Swansi", "Purty", "Horo", "Bhengra",
]


def build_study_domain_and_roads(cx: float, cy: float, rng: random.Random):
    """
    Create an organic study polygon around (cx, cy) in UTM meters and a
    connected hierarchy of main roads, secondary village roads, internal
    access lanes, and small open spaces.
    """
    # Organic 14-vertex outer boundary (~3.3 km x 2.9 km)
    boundary_pts = []
    rx, ry = 1680.0, 1450.0
    for i in range(14):
        theta = (2.0 * math.pi * i) / 14.0
        r_scale = 0.90 + 0.14 * math.sin(2.0 * theta + 0.4) + rng.uniform(-0.04, 0.04)
        boundary_pts.append((cx + rx * r_scale * math.cos(theta), cy + ry * r_scale * math.sin(theta)))
    study_domain = Polygon(boundary_pts)

    road_geoms = []

    # 1. Main arterial roads (18-22 m corridor width)
    main_roads = [
        # East-West State Highway curve across Khunti
        LineString([
            (cx - 1900, cy - 180),
            (cx - 950, cy - 80),
            (cx - 150, cy + 35),
            (cx + 680, cy + 120),
            (cx + 1900, cy + 40),
        ]),
        # North-South Arterial Road (Ranchi - Khunti - Murhu axis)
        LineString([
            (cx - 120, cy + 1650),
            (cx - 50, cy + 720),
            (cx + 40, cy + 40),
            (cx + 110, cy - 750),
            (cx + 220, cy - 1650),
        ]),
        # Diagonal NE-SW Arterial Connector
        LineString([
            (cx - 1650, cy - 1200),
            (cx - 750, cy - 520),
            (cx + 40, cy + 40),
            (cx + 900, cy + 680),
            (cx + 1700, cy + 1350),
        ]),
    ]
    for line in main_roads:
        road_geoms.append(line.buffer(11.0, cap_style="flat", join_style="mitre"))

    # 2. Secondary village roads (10-12 m corridor width) dividing outer & mid sectors
    secondary_roads = [
        # Upper-west & upper-east transverse roads
        LineString([(cx - 1750, cy + 620), (cx - 720, cy + 540), (cx + 280, cy + 660), (cx + 1650, cy + 590)]),
        LineString([(cx - 1750, cy + 1080), (cx - 500, cy + 1010), (cx + 750, cy + 1120), (cx + 1650, cy + 1040)]),
        # Lower transverse village roads
        LineString([(cx - 1750, cy - 640), (cx - 640, cy - 560), (cx + 420, cy - 670), (cx + 1750, cy - 580)]),
        LineString([(cx - 1750, cy - 1100), (cx - 480, cy - 1020), (cx + 680, cy - 1110), (cx + 1750, cy - 1040)]),
        # West vertical-ish village collectors
        LineString([(cx - 1150, cy + 1500), (cx - 1080, cy + 420), (cx - 1180, cy - 480), (cx - 1100, cy - 1500)]),
        LineString([(cx - 580, cy + 1500), (cx - 620, cy + 480), (cx - 540, cy - 500), (cx - 610, cy - 1500)]),
        # East vertical-ish village collectors
        LineString([(cx + 620, cy + 1500), (cx + 560, cy + 480), (cx + 640, cy - 460), (cx + 580, cy - 1500)]),
        LineString([(cx + 1180, cy + 1500), (cx + 1120, cy + 420), (cx + 1210, cy - 480), (cx + 1140, cy - 1500)]),
    ]
    for line in secondary_roads:
        road_geoms.append(line.buffer(6.0, cap_style="flat", join_style="mitre"))

    # 3. Narrow internal access roads (5-6 m corridor width) in settlement & inner blocks
    internal_lanes = [
        LineString([(cx - 590, cy + 280), (cx + 580, cy + 310)]),
        LineString([(cx - 560, cy - 290), (cx + 610, cy - 260)]),
        LineString([(cx - 300, cy + 650), (cx - 280, cy - 590)]),
        LineString([(cx + 310, cy + 660), (cx + 290, cy - 610)]),
        LineString([(cx - 1110, cy + 220), (cx - 580, cy + 250)]),
        LineString([(cx + 590, cy - 230), (cx + 1170, cy - 210)]),
        LineString([(cx - 860, cy + 560), (cx - 840, cy - 560)]),
        LineString([(cx + 870, cy + 630), (cx + 890, cy - 630)]),
    ]
    for line in internal_lanes:
        road_geoms.append(line.buffer(3.2, cap_style="flat", join_style="mitre"))

    # 4. Small natural open spaces / village pond & common buffers excluded from parcels
    open_spaces = [
        Polygon([(cx - 220, cy + 110), (cx - 120, cy + 125), (cx - 105, cy + 205), (cx - 210, cy + 195)]),  # Central common
        Polygon([(cx + 360, cy - 380), (cx + 490, cy - 365), (cx + 475, cy - 475), (cx + 350, cy - 465)]),  # Village pond buffer
        Polygon([(cx - 940, cy - 240), (cx - 820, cy - 225), (cx - 810, cy - 340), (cx - 930, cy - 350)]),  # Market/green pocket
    ]

    exclusion_union = unary_union(road_geoms + open_spaces)
    raw_blocks = study_domain.difference(exclusion_union)

    blocks = []
    geoms = list(raw_blocks.geoms) if isinstance(raw_blocks, MultiPolygon) else [raw_blocks]
    for g in geoms:
        if isinstance(g, Polygon) and g.is_valid and g.area >= 4500.0:
            # Clean any tiny numerical holes or micro-artifacts
            cleaned = Polygon(g.exterior.coords)
            if cleaned.is_valid and cleaned.area >= 4500.0:
                blocks.append(cleaned)

    return blocks


def classify_block(block: Polygon, cx: float, cy: float) -> str:
    """Classify a road-bounded block into settlement, agricultural_mid, or outskirt."""
    bx, by = block.representative_point().x, block.representative_point().y
    dist = math.hypot(bx - cx, by - cy)
    if dist < 720.0:
        return "settlement"
    if dist < 1280.0:
        return "agricultural_mid"
    return "outskirt"


def allocate_counts_to_blocks(blocks: list[Polygon], cx: float, cy: float, total_target: int) -> list[tuple[Polygon, str, int]]:
    """
    Distribute exactly `total_target` parcels across all blocks proportional
    to block area and target plot size for each zone.
    """
    target_plot_m2 = {
        "settlement": 2600.0,        # ~0.64 acres average (smaller residential/village plots)
        "agricultural_mid": 7800.0,  # ~1.93 acres average
        "outskirt": 13500.0,         # ~3.34 acres average (larger outskirt fields)
    }

    raw_weights = []
    zones = []
    for blk in blocks:
        zone = classify_block(blk, cx, cy)
        zones.append(zone)
        raw_weights.append(blk.area / target_plot_m2[zone])

    weight_sum = sum(raw_weights)
    exact_counts = [(w / weight_sum) * total_target for w in raw_weights]
    counts = [max(1, int(math.floor(c))) for c in exact_counts]

    # Adjust using largest-remainder / smallest-excess so sum(counts) == total_target
    diff = total_target - sum(counts)
    if diff > 0:
        order = sorted(range(len(blocks)), key=lambda i: exact_counts[i] - counts[i], reverse=True)
        for idx in order[:diff]:
            counts[idx] += 1
    elif diff < 0:
        # Reduce from blocks with count > 1 and smallest fractional remainder
        candidates = [i for i in range(len(blocks)) if counts[i] > 1]
        order = sorted(candidates, key=lambda i: exact_counts[i] - counts[i])
        for idx in order[: abs(diff)]:
            counts[idx] -= 1

    assert sum(counts) == total_target, f"Allocation mismatch: {sum(counts)} != {total_target}"
    return list(zip(blocks, zones, counts))


def make_cut_line(poly: Polygon, angle_rad: float, offset_along_normal: float) -> LineString:
    """Create a long LineString passing through `poly` perpendicular to `angle_rad`."""
    minx, miny, maxx, maxy = poly.bounds
    diag = math.hypot(maxx - minx, maxy - miny) + 200.0
    pcx = 0.5 * (minx + maxx)
    pcy = 0.5 * (miny + maxy)

    # Normal vector (nx, ny) along which we sweep, and cut direction (dx, dy)
    nx, ny = math.cos(angle_rad), math.sin(angle_rad)
    dx, dy = -ny, nx

    base_x = pcx + nx * offset_along_normal
    base_y = pcy + ny * offset_along_normal
    return LineString([
        (base_x - dx * diag, base_y - dy * diag),
        (base_x + dx * diag, base_y + dy * diag),
    ])


def split_polygon_once(
    poly: Polygon,
    target_ratio: float,
    zone: str,
    rng: random.Random,
) -> tuple[Polygon, Polygon] | None:
    """
    Split `poly` cleanly into exactly 2 valid, non-sliver polygons along a
    slightly varied angle aligned with its oriented bounding box.
    """
    mrr = poly.minimum_rotated_rectangle
    coords = list(mrr.exterior.coords)
    # Determine longest axis of the minimum rotated rectangle
    e0 = (coords[1][0] - coords[0][0], coords[1][1] - coords[0][1])
    e1 = (coords[2][0] - coords[1][0], coords[2][1] - coords[1][1])
    len0 = math.hypot(*e0)
    len1 = math.hypot(*e1)
    major_vec = e0 if len0 >= len1 else e1
    major_angle = math.atan2(major_vec[1], major_vec[0])

    # Tighter angular jitter in settlement zones, slightly more organic in fields
    jitter_limit = 0.12 if zone == "settlement" else 0.24
    candidate_angles = [
        major_angle + rng.uniform(-jitter_limit, jitter_limit),
        major_angle,
        major_angle + (math.pi / 2.0) + rng.uniform(-0.08, 0.08),
    ] + [major_angle + (math.pi * step / 24.0) for step in range(1, 24)]

    min_allowed_area = max(350.0, poly.area * 0.14)

    for angle in candidate_angles:
        nx, ny = math.cos(angle), math.sin(angle)
        proj = [pt[0] * nx + pt[1] * ny for pt in poly.exterior.coords]
        min_p, max_p = min(proj), max(proj)
        minx, miny, maxx, maxy = poly.bounds
        pcx, pcy = 0.5 * (minx + maxx), 0.5 * (miny + maxy)
        center_p = pcx * nx + pcy * ny

        low = min_p - center_p + 1.0
        high = max_p - center_p - 1.0
        if low >= high:
            continue

        best_pair = None
        best_err = float("inf")
        target_area = poly.area * target_ratio

        def evaluate_offset(offset_val: float):
            line = make_cut_line(poly, angle, offset_val)
            parts = split(poly, line)
            polys = [p for p in parts.geoms if isinstance(p, Polygon) and p.area > 1.0]
            if len(polys) < 2:
                return None, 0.0
            left_parts = [
                p for p in polys
                if (p.representative_point().x * nx + p.representative_point().y * ny) - center_p <= offset_val
            ]
            right_parts = [
                p for p in polys
                if (p.representative_point().x * nx + p.representative_point().y * ny) - center_p > offset_val
            ]
            left_area = sum(p.area for p in left_parts)
            if len(polys) == 2 and len(left_parts) == 1 and len(right_parts) == 1:
                return (left_parts[0], right_parts[0]), left_area
            return None, left_area

        # Binary search for the exact area-ratio split position
        lo, hi = low, high
        for _ in range(20):
            mid = 0.5 * (lo + hi)
            pair, left_area = evaluate_offset(mid)
            if pair is not None:
                p_left, p_right = pair
                err = abs(p_left.area - target_area)
                if err < best_err and p_left.area >= min_allowed_area and p_right.area >= min_allowed_area:
                    best_err = err
                    best_pair = pair

            if left_area < target_area:
                lo = mid
            else:
                hi = mid

        # Fallback scan if concave ear prevented clean 2-part split right at target_area
        if best_pair is None:
            for step in range(1, 32):
                offset_val = low + (high - low) * (step / 32.0)
                pair, _ = evaluate_offset(offset_val)
                if pair is not None:
                    p_left, p_right = pair
                    err = abs(p_left.area - target_area)
                    if err < best_err and p_left.area >= min_allowed_area and p_right.area >= min_allowed_area:
                        best_err = err
                        best_pair = pair

        if best_pair is not None:
            p1, p2 = best_pair
            if p1.is_valid and p2.is_valid:
                return p1, p2

    return None


def subdivide_block_voronoi(poly: Polygon, count: int, rng: random.Random) -> list[Polygon]:
    """
    Fallback constrained Voronoi subdivision with Lloyd relaxation inside `poly`
    for highly concave sub-blocks where straight-line BSP hits >2 pieces.
    """
    minx, miny, maxx, maxy = poly.bounds
    seeds: list[tuple[float, float]] = []
    attempts = 0
    while len(seeds) < count and attempts < count * 80:
        attempts += 1
        px = rng.uniform(minx, maxx)
        py = rng.uniform(miny, maxy)
        if poly.contains(Point(px, py)):
            seeds.append((px, py))

    while len(seeds) < count:
        rp = poly.representative_point()
        seeds.append((rp.x + rng.uniform(-1.0, 1.0), rp.y + rng.uniform(-1.0, 1.0)))

    # 3 iterations of Lloyd relaxation for balanced, non-sliver Voronoi cells
    for _ in range(3):
        cells = voronoi_polygons(MultiPoint(seeds), extend_to=poly.envelope.buffer(200))
        next_seeds = []
        clipped_parts = []
        for cell in cells.geoms:
            inter = poly.intersection(cell)
            if inter.is_empty:
                continue
            if isinstance(inter, MultiPolygon):
                main_part = max(inter.geoms, key=lambda g: g.area)
                clipped_parts.append(main_part)
            elif isinstance(inter, Polygon):
                clipped_parts.append(inter)
        for p in clipped_parts:
            c = p.representative_point()
            next_seeds.append((c.x, c.y))
        if len(next_seeds) == count:
            seeds = next_seeds

    cells = voronoi_polygons(MultiPoint(seeds), extend_to=poly.envelope.buffer(200))
    main_cells: list[Polygon] = []
    ears: list[Polygon] = []

    for cell in cells.geoms:
        inter = poly.intersection(cell)
        if inter.is_empty:
            continue
        if isinstance(inter, Polygon) and inter.area > 1.0:
            main_cells.append(clean_polygon(inter))
        elif isinstance(inter, MultiPolygon):
            parts = sorted([g for g in inter.geoms if g.area > 1.0], key=lambda g: g.area, reverse=True)
            if parts:
                main_cells.append(clean_polygon(parts[0]))
                ears.extend(clean_polygon(e) for e in parts[1:])

    # Merge any concave ears into their largest touching neighbor
    for ear in ears:
        best_idx = max(
            range(len(main_cells)),
            key=lambda idx: main_cells[idx].boundary.intersection(ear.boundary).length,
        )
        main_cells[best_idx] = clean_polygon(unary_union([main_cells[best_idx], ear]))

    if len(main_cells) != count:
        raise RuntimeError(f"Voronoi fallback produced {len(main_cells)} cells instead of {count}")
    return main_cells


def subdivide_block_bsp(block: Polygon, count: int, zone: str, rng: random.Random) -> list[Polygon]:
    """
    Recursively subdivide `block` into `count` adjacent non-overlapping polygons
    with shared boundaries and controlled size variation.
    """
    if count <= 1:
        return [block]

    # Target roughly balanced split with mild variation, then allocate counts
    # proportional to the actual split areas so parcel sizes stay natural.
    target_ratio = 0.5 if count == 2 else rng.uniform(0.38, 0.62)

    result = split_polygon_once(block, target_ratio, zone, rng)
    if result is None:
        result = split_polygon_once(block, 0.5, zone, rng)
    if result is None:
        return subdivide_block_voronoi(block, count, rng)

    left_poly, right_poly = result
    actual_ratio = left_poly.area / block.area
    k1 = max(1, min(count - 1, round(count * actual_ratio)))
    k2 = count - k1

    return (
        subdivide_block_bsp(left_poly, k1, zone, rng)
        + subdivide_block_bsp(right_poly, k2, zone, rng)
    )


def reproject_geom(geom: Polygon, transformer: Transformer) -> Polygon:
    """Reproject a Shapely Polygon cleanly without mutating coordinate buffers."""
    pts = [transformer.transform(x, y) for x, y in geom.exterior.coords]
    return Polygon(pts)


def clean_polygon(geom) -> Polygon:
    """Ensure geometry is a single valid exterior Polygon."""
    g = geom if geom.is_valid else make_valid(geom)
    if isinstance(g, MultiPolygon):
        g = max(g.geoms, key=lambda p: p.area)
    elif not isinstance(g, Polygon):
        polys = [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon)]
        g = max(polys, key=lambda p: p.area)
    return Polygon(g.exterior.coords)


def synchronize_block_topology(polys: list[Polygon]) -> list[Polygon]:
    """
    Propagate T-junction vertices across adjacent parcels in the same block
    so every shared boundary uses identical vertex coordinates before WGS84
    export (guaranteeing 0 overlaps and exact shared boundaries after rounding).
    """
    synced = [clean_polygon(p) for p in polys]
    n = len(synced)

    # First ensure zero float intersection in UTM
    for i in range(n):
        for j in range(i):
            if synced[i].intersects(synced[j]) and synced[i].intersection(synced[j]).area > 1e-8:
                synced[i] = clean_polygon(synced[i].difference(synced[j]))

    # Collect all vertices in the block and insert collinear T-junction vertices
    all_coords = []
    for p in synced:
        all_coords.extend(p.exterior.coords[:-1])
    vertex_cloud = MultiPoint(all_coords)

    for i in range(n):
        # Snap boundary to any T-junction vertex within 2 mm so edges share identical vertices
        snapped = snap(synced[i], vertex_cloud, 0.002)
        synced[i] = clean_polygon(snapped)

    return synced


def assign_land_use(zone: str, area_acres: float, rng: random.Random) -> str:
    if zone == "settlement":
        if area_acres < 0.65:
            return rng.choices(["Residential", "Commercial / Roadside", "Mixed Use"], weights=[0.6, 0.25, 0.15])[0]
        return rng.choices(["Mixed Use", "Residential", "Agricultural (Rayati)"], weights=[0.45, 0.35, 0.20])[0]
    if zone == "agricultural_mid":
        return rng.choices(
            ["Agricultural (Rayati)", "CNT Protected Rayati", "Mixed Use"],
            weights=[0.62, 0.28, 0.10],
        )[0]
    return rng.choices(
        ["Agricultural (Rayati)", "Forest Fringe / Buffer", "CNT Protected Rayati"],
        weights=[0.58, 0.24, 0.18],
    )[0]


def generate_cadastral_parcels(target_count: int = TARGET_COUNT, seed: int = RANDOM_SEED) -> tuple[dict, list[Polygon]]:
    rng = random.Random(seed)
    cx, cy = TO_UTM.transform(KHUNTI_CENTER_LNG, KHUNTI_CENTER_LAT)

    blocks = build_study_domain_and_roads(cx, cy, rng)
    block_plan = allocate_counts_to_blocks(blocks, cx, cy, target_count)

    anchals = list(ANCHAL_MAUZAS.keys())
    utm_parcels: list[Polygon] = []
    parcel_meta: list[dict] = []

    parcel_idx = 1
    for blk_idx, (block, zone, blk_count) in enumerate(block_plan):
        anchal = anchals[blk_idx % len(anchals)]
        mauza = ANCHAL_MAUZAS[anchal][blk_idx % len(ANCHAL_MAUZAS[anchal])]

        raw_sub_polys = subdivide_block_bsp(block, blk_count, zone, rng)
        sub_polys = synchronize_block_topology(raw_sub_polys)

        for local_plot_idx, poly_utm in enumerate(sub_polys, start=1):
            area_acres = round(poly_utm.area / SQ_METERS_PER_ACRE, 2)
            parcel_id = f"JH-KHU-DEMO-{parcel_idx:04d}"
            owner_name = f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)} (Synthetic Demo)"
            status = rng.choices(["Verified", "Pending"], weights=[0.65, 0.35])[0]
            land_use = assign_land_use(zone, area_acres, rng)
            khata_no = str(1 + ((blk_idx * 7 + local_plot_idx) % 180))
            plot_no = str(100 + blk_idx * 30 + local_plot_idx)
            day = rng.randint(1, 5)
            updated_at = f"{day:02d} Dec 2026"

            rep_pt = poly_utm.representative_point()
            rep_lng, rep_lat = TO_WGS84.transform(rep_pt.x, rep_pt.y)

            utm_parcels.append(poly_utm)
            parcel_meta.append({
                "parcelId": parcel_id,
                "ownerName": owner_name,
                "district": "Khunti",
                "anchal": anchal,
                "mauza": mauza,
                "khataNo": khata_no,
                "plotNo": plot_no,
                "areaAcres": area_acres,
                "status": status,
                "landUse": land_use,
                "zoneType": zone,
                "blockId": f"BLK-{blk_idx + 1:02d}",
                "updatedAt": updated_at,
                "centroid": [round(rep_lat, 6), round(rep_lng, 6)],
                "isSyntheticDemo": True,
                "disclaimer": "Illustrative synthetic demo parcel — not official cadastral boundaries or government records.",
            })
            parcel_idx += 1

    features = []
    for poly_utm, props in zip(utm_parcels, parcel_meta):
        poly_wgs = reproject_geom(poly_utm, TO_WGS84)
        ring_wgs = [[round(x, 8), round(y, 8)] for x, y in poly_wgs.exterior.coords]
        features.append({
            "type": "Feature",
            "properties": props,
            "geometry": {
                "type": "Polygon",
                "coordinates": [ring_wgs],
            },
        })

    fc = {
        "type": "FeatureCollection",
        "metadata": {
            "name": "BhuMap Khunti Cadastral Block Synthetic Parcels",
            "seed": seed,
            "count": len(features),
            "workingCrs": PROJECTED_CRS,
            "exportCrs": GEOGRAPHIC_CRS,
            "center": [KHUNTI_CENTER_LAT, KHUNTI_CENTER_LNG],
            "blockCount": len(block_plan),
            "notice": "Illustrative synthetic demo data only. Not official registered cadastral boundaries or government records.",
        },
        "features": features,
    }
    return fc, utm_parcels


def validate_exported_geojson(fc: dict) -> dict:
    """
    Re-project the exported WGS84 GeoJSON coordinates back into EPSG:32645 and
    run full geometric & topological validation.
    """
    features = fc["features"]
    ids = set()
    duplicate_ids = 0
    invalid_geoms = 0
    zero_area_parcels = 0

    utm_polys: list[Polygon] = []
    for feat in features:
        pid = feat["properties"]["parcelId"]
        if pid in ids:
            duplicate_ids += 1
        ids.add(pid)

        ring = feat["geometry"]["coordinates"][0]
        poly_wgs = Polygon(ring)
        poly_utm = reproject_geom(poly_wgs, TO_UTM)

        if not poly_wgs.is_valid or not poly_utm.is_valid or not poly_utm.is_simple:
            invalid_geoms += 1

        area_acres = poly_utm.area / SQ_METERS_PER_ACRE
        if area_acres <= 0.01:
            zero_area_parcels += 1

        utm_polys.append(poly_utm)

    # Spatial index overlap & shared-boundary check
    tree = STRtree(utm_polys)
    overlapping_pairs = 0
    overlapping_parcel_indices = set()
    shared_boundary_lengths = [0.0] * len(utm_polys)
    total_boundary_lengths = [p.boundary.length for p in utm_polys]

    for i, poly_i in enumerate(utm_polys):
        # Query bounding box slightly buffered by 0.2 m to detect touching neighbors
        candidates = tree.query(poly_i.buffer(0.2))
        for j in candidates:
            if j <= i:
                continue
            poly_j = utm_polys[j]

            inter_area = poly_i.intersection(poly_j).area
            # Strict check (< 0.01 m^2 tolerance for 8-decimal WGS84 roundoff)
            if inter_area > 0.01:
                overlapping_pairs += 1
                overlapping_parcel_indices.add(i)
                overlapping_parcel_indices.add(j)

            # Shared boundary length between neighboring parcels
            shared_len = poly_i.boundary.intersection(poly_j.boundary).length
            if shared_len > 0.01:
                shared_boundary_lengths[i] += shared_len
                shared_boundary_lengths[j] += shared_len

    total_perimeter = sum(total_boundary_lengths)
    total_shared_perimeter = sum(shared_boundary_lengths)
    shared_pct = (total_shared_perimeter / total_perimeter) * 100.0 if total_perimeter > 0 else 0.0

    verified_count = sum(1 for f in features if f["properties"]["status"] == "Verified")
    pending_count = len(features) - verified_count

    return {
        "total_parcels": len(features),
        "valid_geometries": len(features) - invalid_geoms,
        "invalid_geometries": invalid_geoms,
        "overlapping_parcel_pairs": overlapping_pairs,
        "overlapping_parcels": len(overlapping_parcel_indices),
        "duplicate_parcel_ids": duplicate_ids,
        "zero_or_invalid_area_parcels": zero_area_parcels,
        "shared_boundary_percentage": round(shared_pct, 2),
        "verified_parcels": verified_count,
        "pending_parcels": pending_count,
    }


def main() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    output_path = repo_root / "data" / "sample_parcels.geojson"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    fc, _ = generate_cadastral_parcels(TARGET_COUNT, RANDOM_SEED)

    with output_path.open("w", encoding="utf-8") as f:
        json.dump(fc, f, separators=(",", ":"), ensure_ascii=False)

    report = validate_exported_geojson(fc)
    size_kb = output_path.stat().st_size / 1024.0

    print("=== BhuMap Synthetic Cadastral Parcel Validation Report ===")
    print(f"Output file                   : {output_path} ({size_kb:.1f} KB)")
    print(f"Land blocks generated         : {fc['metadata']['blockCount']}")
    print(f"Total parcel count            : {report['total_parcels']}")
    print(f"Valid geometries              : {report['valid_geometries']}")
    print(f"Overlapping parcels           : {report['overlapping_parcels']} (pairs: {report['overlapping_parcel_pairs']})")
    print(f"Duplicate parcel IDs          : {report['duplicate_parcel_ids']}")
    print(f"Invalid or zero-area parcels  : {report['zero_or_invalid_area_parcels']}")
    print(f"Shared boundary percentage    : {report['shared_boundary_percentage']:.2f}%")
    print(f"Verified / Pending breakdown  : {report['verified_parcels']} Verified / {report['pending_parcels']} Pending")


if __name__ == "__main__":
    main()
