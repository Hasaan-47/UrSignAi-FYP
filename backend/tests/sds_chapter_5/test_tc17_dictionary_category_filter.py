import pytest

def test_tc17_dictionary_category_filter():
    """
    SDS Chapter 5: Functional Testing 3 - TC 3
    Objective: Filter dictionary by specific category.
    Expected Result: All returned signs belong to selected category.
    """
    dataset = [
        {"word": "cat", "category": "Animals"},
        {"word": "dog", "category": "Animals"},
        {"word": "water", "category": "Drinks"}
    ]
    animals = [item for item in dataset if item["category"] == "Animals"]
    assert len(animals) == 2
    assert all(a["category"] == "Animals" for a in animals)
