# Journey Pages

Use the workspace menu → + Journey Page, or type /journey on a Page line. Save to Page commits a draft. The full-screen editor isolates map gestures from canvas gestures. A journey belongs to its card and travels with Page JSON. Duplicating the card copies its data. Other Pages do not share changes.

The initial Sheffield example uses approximate public pins and illustrative local times. Home is deliberately unpinned. Use the options menu → New journey to clear the draft. Tap the map to append, tap a stop to move a shared pin or change a visit, and select a connection to edit its mode, duration, delay, service and fixed departure. Tap Leave at for the latest feasible departure. Fixed times use the same local day. A timing conflict does not rebook anything. New links default to a 10-minute walk pending review.

This is a planning prototype. Lines connect pins directly. There is no timetable, route matching, turn guidance, automatic boarding detection or background tracking. Locate me uses a foreground geolocation watch until stopped or closed. Use HTTPS or localhost. Map tiles are requested from OpenStreetMap for the visible area. Coordinates and booking notes entered into a plan are included in local storage and workspace exports. Avoid sensitive booking information. The standalone planner has a single local save slot.

Run npm test, then node tests/journey.test.cjs. The public/journey directory contains the planner, its Page adapter and Leaflet 1.9.4 with its BSD licence. The checked-in dist snapshot is legacy. Run the build to regenerate it from public, or serve public directly.


Start journey opens a foreground session. The first leg is the starting point. Two sufficiently accurate readings near the next pin, followed by two outside the departure radius, advance the highlighted leg. Low accuracy and missing pins prevent progression. This is an estimate and cannot establish boarding, activity completion or the exact route. Pause or End journey stops the watch. Live positions are not written into the plan unless you explicitly select Use current location and confirm the resulting place.

Search by place name or address uses Photon. UK postcode searches use Postcodes.io. Only explicitly submitted searches go to those services. Choose on map works without submitting a search. The browser needs network access for search and map tiles.
