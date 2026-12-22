"""Run with python3 -m unittest discover -s tour."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).parent


class TourTests(unittest.TestCase):
    def test_checkpoints(self):
        story = json.loads((ROOT / "story.json").read_text())
        self.assertEqual(len(story["chapters"]), 8)
        seen = set()
        for i, chapter in enumerate(story["chapters"], 1):
            visible = {n["id"] for n in story["nodes"] if n["chapter"] <= i}
            self.assertIn(chapter["focus"], visible)
            self.assertTrue(seen <= visible)
            seen = visible
            for edge in story["edges"]:
                if edge["chapter"] <= i:
                    self.assertIn(edge["from"], visible)
                    self.assertIn(edge["to"], visible)
        self.assertEqual(len(seen), len(story["nodes"]))
        for node in story["nodes"]:
            self.assertIn(node["source"], story["sources"])
            self.assertIn(node["kind"], ("fact", "topic", "inference"))
            self.assertTrue(1822 <= node["year"] <= 1991)

    def test_portable_file(self):
        from build import render
        html = render()
        self.assertNotIn("<script src", html)
        self.assertNotIn("{{story}}", html)
        self.assertIn("Analytical Engine", html)
        self.assertIn("1991", html)

    def test_only_the_web_bundle_offers_bevy(self):
        from build import render

        flag = '<meta name="bevy-bundle"'
        self.assertIn(flag, render(bundled=True))
        self.assertNotIn(flag, render())
