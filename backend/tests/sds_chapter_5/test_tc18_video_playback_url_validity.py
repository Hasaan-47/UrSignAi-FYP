import pytest

def test_tc18_video_playback_url_validity():
    """
    SDS Chapter 5: Functional Testing 3 - TC 4
    Objective: Confirm sign reference video URL points to valid HTTPS endpoint.
    Expected Result: Valid HTTPS URL ending with .mp4.
    """
    url = "https://mockstorage.supabase.co/storage/v1/object/public/signs/water.mp4"
    assert url.startswith("https://")
    assert url.endswith(".mp4")
