import pytest
from app.services.sentence_service import plain_join

def test_tc05_multi_word_token_queue_plain_join():
    """
    SDS Chapter 5: Unit Testing 2 - TC 1
    Objective: Join multiple word tokens sequentially for both English and Urdu.
    Expected Result: English: 'you want water' | Urdu: 'آپ چاہتے پانی'
    """
    tokens = [
        {"word": "you", "urdu": "آپ", "english": "you"},
        {"word": "want", "urdu": "چاہتے", "english": "want"},
        {"word": "water", "urdu": "پانی", "english": "water"}
    ]
    pj = plain_join(tokens)
    assert pj["english"] == "you want water"
    assert pj["urdu"] == "آپ چاہتے پانی"
