import unittest
from unittest.mock import patch
import requests
from fastapi import HTTPException
from backend import amenities


class AmenitiesTests(unittest.TestCase):
    def setUp(self):
        amenities._cache.clear()
        key = patch.object(amenities.settings, "GEOAPIFY_API_KEY", "test-key")
        key.start()
        self.addCleanup(key.stop)

    @patch("backend.amenities.requests.get")
    def test_geojson_conversion_and_cache(self, get):
        get.return_value.json.return_value = {"features": [
            {"geometry": {"coordinates": [73, 19]}, "properties": {
                "name": "School", "place_id": "school-1", "categories": ["education.school"]}},
            {"geometry": {"coordinates": [0, 0]}, "properties": {
                "name": "Station", "categories": ["public_transport.train"]}},
            {"geometry": {}, "properties": {}},
        ]}
        result = amenities.lookup_amenities(19, 73)
        self.assertEqual(result["source"], "geoapify")
        self.assertEqual(len(result["elements"]), 2)
        self.assertEqual(result["elements"][0]["lat"], 19)
        self.assertEqual(result["elements"][0]["tags"]["amenity"], "school")
        self.assertEqual(result["elements"][1]["tags"]["railway"], "station")
        self.assertEqual(get.call_args.kwargs["params"]["filter"], "circle:73,19,2000")
        self.assertEqual(amenities.lookup_amenities(19, 73), result)
        self.assertEqual(get.call_count, 1)

    @patch("backend.amenities.requests.get")
    def test_transport_categories_preserved(self, get):
        categories = ["public_transport.subway", "public_transport.bus", "airport.international", "airport.terminal", "public_transport.subway.entrance"]
        get.return_value.json.return_value = {"features": [
            {"geometry": {"coordinates": [73, 19]}, "properties": {
                "name": category, "categories": [category]}} for category in categories
        ]}
        result = amenities.lookup_amenities(19, 73)
        tags = [element["tags"] for element in result["elements"]]
        self.assertEqual(tags[0]["station"], "subway")
        self.assertEqual(tags[1]["highway"], "bus_stop")
        self.assertEqual(tags[2]["aeroway"], "aerodrome")
        self.assertEqual(tags[3]["aeroway"], "terminal")
        self.assertEqual(tags[4]["railway"], "subway_entrance")
        requested = get.call_args.kwargs["params"]["categories"].split(",")
        self.assertIn("airport", requested)
        self.assertIn("public_transport.bus", requested)

    @patch("backend.amenities.requests.get")
    def test_failure_is_not_cached_or_exposed(self, get):
        get.side_effect = requests.HTTPError("https://provider/?apiKey=secret")
        with self.assertRaises(HTTPException) as caught:
            amenities.lookup_amenities(19, 73)
        self.assertEqual(caught.exception.status_code, 503)
        self.assertNotIn("secret", caught.exception.detail)
        self.assertFalse(amenities._cache)

    @patch("backend.amenities.requests.get")
    def test_malformed_response_is_not_cached(self, get):
        get.return_value.json.return_value = {"error": "failed"}
        with self.assertRaises(HTTPException):
            amenities.lookup_amenities(19, 73)
        self.assertFalse(amenities._cache)

    @patch("backend.amenities.requests.get")
    def test_missing_key_makes_no_request(self, get):
        with patch.object(amenities.settings, "GEOAPIFY_API_KEY", ""):
            with self.assertRaises(HTTPException):
                amenities.lookup_amenities(19, 73)
        get.assert_not_called()


if __name__ == "__main__":
    unittest.main()
