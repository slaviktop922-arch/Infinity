from ultron.tools.youtube import _video_id


def test_video_id_accepts_id_and_supported_urls():
    expected = "dQw4w9WgXcQ"
    assert _video_id(expected) == expected
    assert _video_id(f"https://www.youtube.com/watch?v={expected}") == expected
    assert _video_id(f"https://youtu.be/{expected}") == expected
    assert _video_id(f"https://www.youtube.com/shorts/{expected}") == expected
    assert _video_id(f"https://www.youtube.com/embed/{expected}") == expected


def test_video_id_rejects_untrusted_or_malformed_urls():
    assert _video_id("https://example.com/watch?v=dQw4w9WgXcQ") is None
    assert _video_id("https://notyoutube.com/watch?v=dQw4w9WgXcQ") is None
    assert _video_id("not-a-video-id") is None
    assert _video_id("https://youtube.com/watch?v=bad") is None
