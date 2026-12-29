# Journey Pages

Use the workspace menu → + Journey Page, or type /journey on a Page line. Save to Page commits a draft. The full-screen editor isolates map gestures from canvas gestures. A journey belongs to its card and travels with Page JSON. Duplicating the card copies its data. Other Pages do not share changes.

The initial Sheffield example uses approximate public pins and illustrative local times. Home is deliberately unpinned. Use the options menu → New journey to clear the draft. Tap the map to append, tap a stop to move a shared pin or change a visit, and select a connection to edit its mode, duration, delay, service and fixed departure. Tap Leave at for the latest feasible departure. Fixed times use the same local day. A timing conflict does not rebook anything. New links start in walking mode and use the selected endpoints to calculate travel time.

This is a planning prototype. Links without road routing are schematic. There is no timetable, route matching, turn guidance, automatic boarding detection or background tracking. Locate me uses a foreground geolocation watch until stopped or closed. Use HTTPS or localhost. Map tiles are requested from OpenStreetMap for the visible area. Saved places and booking notes are included in local storage and workspace exports. Avoid sensitive booking information. The standalone planner has a single local save slot.

Run npm test, then node tests/journey.test.cjs. The public/journey directory contains the planner, its Page adapter and Leaflet 1.9.4 with its BSD licence. The checked-in dist snapshot is legacy. Run the build to regenerate it from public, or serve public directly.


Start journey opens a foreground session. The first leg is the starting point. Two sufficiently accurate readings near the next pin, followed by two outside the departure radius, advance the highlighted leg. Low accuracy and missing pins prevent progression. This is an estimate and cannot establish boarding, activity completion or the exact route. Pause or End journey stops the watch. Live positions are not written into the plan unless you explicitly select Use current location and confirm the resulting place.

Search by place name or address uses Photon. UK postcode searches use Postcodes.io. Only explicitly submitted searches go to those services. Choose on map works without submitting a search. The browser needs network access for search and map tiles.

## Map and travel times

The regional basemap uses a simplified extract from [OpenFreeMap](https://openfreemap.org/) via © [OpenMapTiles](https://openmaptiles.org/), based on © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The embedded database in public/journey/region.js is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It contains gzip-compressed JSON encoded in base64, indexed by zoom/x/y, with local 4096-unit paths and labels. It covers the Nottingham–Sheffield corridor with additional detail in both cities. Street tiles outside the bundled coverage require internet. Stop symbols represent places. Transport symbols and line patterns represent modes. At wide zoom levels, zoom in for icons on short legs.

Walking, cycling, car and taxi requests send endpoint coordinates to the [FOSSGIS OSRM service](https://routing.openstreetmap.de/about.html). Requests are serialised and cached for the session. Use a dedicated service before wider deployment. The provider can log requests. Times exclude traffic, taxi pickup and disruptions. If unavailable, an approximate travel time uses straight-line distance × 1.25 and a typical speed for the chosen mode. Public transport estimates use the same heuristic and do not include unscheduled waits. Booked sample coach times override estimates. A missing location cannot be routed.
