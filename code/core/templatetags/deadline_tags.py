from django import template
from django.utils import timezone

register = template.Library()


@register.filter
def due_state(value):
    """past, soon (inside 24 hours) or later, measured on the server clock."""
    seconds = (value - timezone.now()).total_seconds()
    return "past" if seconds < 0 else "soon" if seconds < 86400 else "later"


@register.filter
def due_in(value):
    """One-unit distance to a deadline: 'in 2 days', 'in 5 hours', '40 min ago'."""
    seconds = (value - timezone.now()).total_seconds()
    for size, unit in ((86400, "day"), (3600, "hour"), (60, "min")):
        if abs(seconds) >= size:
            count = int(abs(seconds) // size)
            text = f"{count} {unit}{'s' if count != 1 and unit != 'min' else ''}"
            break
    else:
        text = "under a minute"
    return f"in {text}" if seconds >= 0 else f"{text} ago"
