"""Select a bundled page of each enabled collection."""

from urllib.parse import urlencode


def page_windows(collections, query):
    result = {}
    values = {f"page-{collection}": query.get(f"page-{collection}", "")[:8] for collection in collections}
    for collection, config in collections.items():
        count, size = config["count"], config["size"]
        total = max(1, (count + size - 1) // size)
        key = f"page-{collection}"
        raw = values[key]
        current = min(total, max(1, int(raw))) if raw.isascii() and raw.isdigit() else 1

        def link(number):
            parameters = {name: value for name, value in values.items() if value.isascii() and value.isdigit()}
            parameters[key] = number
            return "?" + urlencode(parameters) + "#" + config["anchor"]

        result[collection] = {
            "start": (current - 1) * size, "end": current * size,
            "current": current, "total": total,
            "previous": link(current - 1) if current > 1 else "",
            "next": link(current + 1) if current < total else "",
        }
    return result
