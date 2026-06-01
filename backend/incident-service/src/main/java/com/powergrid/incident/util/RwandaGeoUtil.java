package com.powergrid.incident.util;

import java.util.Locale;
import java.util.Map;

/**
 * Approximate district centroids for Rwanda — used when incidents have no GPS pin.
 */
public final class RwandaGeoUtil {

    private static final double[] DEFAULT_CENTER = new double[]{-1.9441, 30.0619};

    private static final Map<String, double[]> DISTRICT_CENTERS = Map.ofEntries(
            Map.entry("bugesera", new double[]{-2.162, 30.139}),
            Map.entry("gatsibo", new double[]{-1.672, 30.434}),
            Map.entry("kayonza", new double[]{-1.857, 30.524}),
            Map.entry("kirehe", new double[]{-2.165, 30.643}),
            Map.entry("ngoma", new double[]{-2.152, 30.486}),
            Map.entry("nyagatare", new double[]{-1.298, 30.326}),
            Map.entry("rwamagana", new double[]{-1.949, 30.434}),
            Map.entry("gasabo", new double[]{-1.929, 30.104}),
            Map.entry("kicukiro", new double[]{-1.970, 30.109}),
            Map.entry("nyarugenge", new double[]{-1.944, 30.061}),
            Map.entry("burera", new double[]{-1.479, 29.784}),
            Map.entry("gakenke", new double[]{-1.663, 29.758}),
            Map.entry("gicumbi", new double[]{-1.576, 30.067}),
            Map.entry("musanze", new double[]{-1.500, 29.634}),
            Map.entry("rulindo", new double[]{-1.807, 29.979}),
            Map.entry("gisagara", new double[]{-2.576, 29.911}),
            Map.entry("huye", new double[]{-2.597, 29.739}),
            Map.entry("kamonyi", new double[]{-2.015, 29.878}),
            Map.entry("muhanga", new double[]{-2.084, 29.755}),
            Map.entry("nyamagabe", new double[]{-2.351, 29.552}),
            Map.entry("nyanza", new double[]{-2.352, 29.751}),
            Map.entry("nyaruguru", new double[]{-2.437, 29.563}),
            Map.entry("ruhango", new double[]{-2.255, 29.758}),
            Map.entry("karongi", new double[]{-2.062, 29.348}),
            Map.entry("ngororero", new double[]{-1.743, 29.544}),
            Map.entry("nyabihu", new double[]{-1.657, 29.505}),
            Map.entry("rubavu", new double[]{-1.693, 29.268}),
            Map.entry("rusizi", new double[]{-2.479, 28.908}),
            Map.entry("rutsiro", new double[]{-2.082, 29.348}),
            Map.entry("nyamasheke", new double[]{-2.406, 29.081})
    );

    private RwandaGeoUtil() {
    }

    public static boolean isWithinRwanda(double latitude, double longitude) {
        return latitude >= -2.84 && latitude <= -1.05 && longitude >= 28.86 && longitude <= 30.9;
    }

    public static void applyIncidentCoordinates(
            com.powergrid.incident.model.Incident incident,
            Double latitude,
            Double longitude
    ) {
        if (latitude != null || longitude != null) {
            if (latitude == null || longitude == null) {
                throw new IllegalArgumentException("Both latitude and longitude are required for a map pin.");
            }
            if (!isWithinRwanda(latitude, longitude)) {
                throw new IllegalArgumentException("Map pin must be inside Rwanda.");
            }
            incident.setLatitude(latitude);
            incident.setLongitude(longitude);
            return;
        }

        double[] resolved = coordinatesFromAdministrativeText(incident.getDistrict(), incident.getLocation());
        incident.setLatitude(resolved[0]);
        incident.setLongitude(resolved[1]);
    }

    public static double[] coordinatesFromAdministrativeText(String district, String location) {
        if (district != null && !district.isBlank()) {
            String districtKey = district.trim().toLowerCase(Locale.ROOT);
            if (!districtKey.equals("gps pin") && DISTRICT_CENTERS.containsKey(districtKey)) {
                return DISTRICT_CENTERS.get(districtKey);
            }
        }

        String combined = ((location == null ? "" : location) + " " + (district == null ? "" : district))
                .toLowerCase(Locale.ROOT);
        for (Map.Entry<String, double[]> entry : DISTRICT_CENTERS.entrySet()) {
            if (combined.contains(entry.getKey())) {
                return entry.getValue();
            }
        }

        if (combined.contains("kigali")) {
            return DISTRICT_CENTERS.get("nyarugenge");
        }

        return DEFAULT_CENTER;
    }

    public static double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double earthRadiusKm = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadiusKm * c;
    }

    public static int estimateTravelMinutes(double distanceKm) {
        return Math.max(8, (int) Math.round(8 + distanceKm * 2.4));
    }

    public static boolean districtsMatch(String left, String right) {
        if (left == null || right == null || left.isBlank() || right.isBlank()) {
            return false;
        }
        String a = left.trim().toLowerCase(Locale.ROOT);
        String b = right.trim().toLowerCase(Locale.ROOT);
        return a.equals(b) || a.contains(b) || b.contains(a);
    }
}
