#!/bin/sh
# Download the raw OpenStreetMap extract for the St. George campus into data/osm/.
# The public Overpass server is often at capacity: each query retries with a pause,
# and OVERPASS_API selects a mirror.
set -e
cd "$(dirname "$0")/.."
OUT=data/osm
mkdir -p "$OUT"
API=${OVERPASS_API:-https://overpass-api.de/api/interpreter}
UA="uoft-digital-twin/1.1"
B='43.6545,-79.4060,43.6715,-79.3855'

get() {  # get <file> <query>
  curl -sSf --retry 8 --retry-delay 30 --retry-all-errors -m 240 -A "$UA" \
    -o "$OUT/$1" --data-urlencode "data=$2" "$API"
  echo "$1 ok"
  sleep 5
}

get buildings.json "[out:json][timeout:120];
( way[\"building\"]($B); relation[\"building\"]($B); way[\"building:part\"]($B); );
out body geom;"

get landscape.json "[out:json][timeout:120];
( way[\"highway\"]($B);
  way[\"leisure\"~\"park|garden|pitch|sports_centre|stadium|track\"]($B);
  relation[\"leisure\"~\"park|garden\"]($B);
  way[\"landuse\"~\"grass|recreation_ground|village_green\"]($B);
  way[\"natural\"~\"water|wood|scrub\"]($B);
  way[\"amenity\"=\"parking\"]($B);
  way[\"railway\"~\"subway|rail\"]($B);
  node[\"railway\"=\"station\"]($B);
  node[\"station\"=\"subway\"]($B); );
out body geom;"

get campus.json "[out:json][timeout:120];
( way[\"amenity\"=\"university\"](43.640,-79.420,43.680,-79.370);
  relation[\"amenity\"=\"university\"](43.640,-79.420,43.680,-79.370);
  way[\"amenity\"=\"college\"](43.640,-79.420,43.680,-79.370);
  relation[\"amenity\"=\"college\"](43.640,-79.420,43.680,-79.370); );
out body geom;"

get trees.json "[out:json][timeout:60];
( node[\"natural\"=\"tree\"]($B); );
out body;"

# street-level detail: streetcar tracks and stops, public art, memorials, fountains
get details.json "[out:json][timeout:120];
( way[\"railway\"=\"tram\"]($B);
  node[\"railway\"=\"tram_stop\"]($B);
  node[\"tourism\"=\"artwork\"]($B); way[\"tourism\"=\"artwork\"]($B);
  node[\"historic\"~\"^(memorial|monument|statue)$\"]($B); way[\"historic\"~\"^(memorial|monument)$\"]($B);
  node[\"amenity\"=\"fountain\"]($B); way[\"amenity\"=\"fountain\"]($B); );
out body geom;"

# streetcar route numbers for the stops (relation members only, no geometry)
get routes.json "[out:json][timeout:60];
node[\"railway\"=\"tram_stop\"]($B); rel(bn)[\"route\"=\"tram\"];
out body;"

ls -la "$OUT"
