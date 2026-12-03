#!/usr/bin/env python3
"""Whole Town map, step W7b: print the "zip" block (real Census ZIP boundary) for a score file.
Usage: python3 m/tools/zip_shape.py <5-digit ZIP>
Prints {"code": "28025", "poly": [[lng, lat], ...], "box": [S, N, W, E]} with the outer ring simplified to ~100 m.
Make sure the map box from stitch_map.py covers "box" (plus a little margin) so the whole ZIP shows."""
import json, sys, urllib.request
z = sys.argv[1]
assert z.isdigit() and len(z) == 5, 'ZIP must be 5 digits'
url = ('https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/1/query?where=ZCTA5%3D%27'
       + z + '%27&outFields=ZCTA5&returnGeometry=true&outSR=4326&maxAllowableOffset=0.0008&f=geojson')
d = json.load(urllib.request.urlopen(url, timeout=60))
if not d.get('features'):
    sys.exit('No Census ZIP area for ' + z)
g = d['features'][0]['geometry']
ring = g['coordinates'][0] if g['type'] == 'Polygon' else max((p[0] for p in g['coordinates']), key=len)
poly = [[round(x, 4), round(y, 4)] for x, y in ring]
ys = [p[1] for p in poly]; xs = [p[0] for p in poly]
print(json.dumps({'code': z, 'poly': poly, 'box': [min(ys), max(ys), min(xs), max(xs)]}, separators=(',', ':')))
