import pytest
from app.services.sentence_service import plain_join

def test_tc06_duplicate_tokens_plain_join():
    """
    SDS Chapter 5: Unit Testing 2 - TC 2
    Objective: Tokens list with duplicate intentional words should join safely.
    Expected Result: Preserves words without raising exception.
    """
    tokens = [
        {"word": "water", "urdu": "پانی", "english": "water"},
        {"word": "water", "urdu": "پانی", "english": "water"},
        {"word": "help", "urdu": "مدد", "english": "help"}
    ]
    pj = plain_join(tokens)
    assert "water" in pj["english"]
    assert "help" in pj["english"]
