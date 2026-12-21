"""Slug assignment tests for sync-videos.py. Run: python -m unittest scripts/test_sync_videos.py"""

import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "sync_videos", Path(__file__).with_name("sync-videos.py")
)
sv = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sv)


def row(series, title, ident, live="2026-11-12"):
    return {
        "Title": title,
        "Video Title": f"{series}: {title}",
        "Audience": None,
        "Series": series,
        "MarineNet URL": sv.CANONICAL_URL % ident,
        "MarineNet": live,
        "Recorded": None,
        "Upload Date": None,
    }


A = row("Creating Correspondence", "Endorsements", "AAAAAAAAAAAA")
B = row("Semper Scribe", "Endorsements", "BBBBBBBBBBBB")


def ids(catalog):
    return {slug: sv.media_id(entry["videoUrl"]) for slug, entry in catalog.items()}


class SlugAssignment(unittest.TestCase):
    def test_unique_title_keeps_plain_slug(self):
        self.assertEqual(ids(sv.build([A], {})[0]), {"endorsements": "AAAAAAAAAAAA"})

    def test_new_shared_title_qualifies_both(self):
        catalog, report = sv.build([A, B], {})
        self.assertEqual(
            set(catalog),
            {"creating-correspondence-endorsements", "semper-scribe-endorsements"},
        )
        self.assertEqual(report["collisions"], [])

    def test_shipped_page_keeps_address_in_any_row_order(self):
        shipped, _ = sv.build([A], {})
        want = {
            "endorsements": "AAAAAAAAAAAA",
            "semper-scribe-endorsements": "BBBBBBBBBBBB",
        }
        self.assertEqual(ids(sv.build([A, B], shipped)[0]), want)
        self.assertEqual(ids(sv.build([B, A], shipped)[0]), want)

    def test_replaced_video_keeps_address(self):
        shipped, _ = sv.build([A], {})
        new = row("Creating Correspondence", "Endorsements", "CCCCCCCCCCCC")
        self.assertEqual(
            ids(sv.build([B, new], shipped)[0])["endorsements"], "CCCCCCCCCCCC"
        )

    def test_retirement_drops_only_the_retired_page(self):
        shipped, _ = sv.build([A], {})
        shipped, _ = sv.build([A, B], shipped)
        gone_a = {**A, "MarineNet": None}
        catalog, report = sv.build([gone_a, B], shipped)
        self.assertEqual(set(catalog), {"semper-scribe-endorsements"})
        self.assertIn("endorsements", sv.retired_slugs(report, catalog))
        gone_b = {**B, "MarineNet": None}
        catalog, report = sv.build([A, gone_b], shipped)
        self.assertEqual(set(catalog), {"endorsements"})
        self.assertIn(
            "semper-scribe-endorsements", sv.retired_slugs(report, catalog)
        )

    def test_same_series_and_title_is_reported(self):
        twin = row("Semper Scribe", "Endorsements", "DDDDDDDDDDDD")
        self.assertEqual(len(sv.build([B, twin], {})[1]["collisions"]), 1)


if __name__ == "__main__":
    unittest.main()
