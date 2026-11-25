import pytest
from app.services.sentence_service import plain_join

def test_tc07_empty_token_list_returns_empty_strings():
    """
    SDS Chapter 5: Unit Testing 2 - TC 3
    Objective: Empty token queue should return empty strings safely.
    Expected Result: english='' and urdu='' without error.
    """
    tokens = []
    pj = plain_join(tokens)
    assert pj["english"] == ""
    assert pj["urdu"] == ""
