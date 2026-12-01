"""Build the guided home page from the Markdown body of index.md.

The home page content is Markdown, so it survives any Markdown converter and
reads well without this hook. Each item sits in a box made from Infima's grid
and card classes, which Docusaurus styles out of the box; other renderers show
plain Markdown. The front matter only adds presentation hints for
templates/guided-home-page.html.

Body format (everything before the first `##` heading is ignored here; lines
that start with `<` are layout markup and are skipped):

    ## Section title

    Optional description paragraph.

    <div class="row">
    <div class="col col--6 margin-bottom--md"><div class="card padding--md">

    **[Item title](docs/path.md)**

    Item text.

    </div></div>
    </div>

A step card uses a numbered `###` heading, an optional framework list (shown
as a dropdown picker), and a call-to-action link on its own line. A trailing
arrow on the call to action is dropped here, because the template adds an icon:

    ### 1. Step title

    Step text.

    - [Framework](docs/path.md)

    [Call to action →](docs/path.md)

Front matter hints, one entry per `##` section, in the same order:

    home:
      sections:
        - layout: steps | tiles | stages | links
          featured: true          (optional)
          eyebrow: Start here     (optional)
          icons: [...]            (one octicon per item, in order)
          logos: [...]            (one logo per framework, in order)

The hook merges the two into `page.meta["home"]["sections"]`, the structure the
template renders, and logs a warning when the two do not line up or a link
points to a page that is not part of the site.
"""

import logging
import re

log = logging.getLogger("mkdocs.plugins.home_page")

TEMPLATE = "templates/guided-home-page.html"

LINKED_TITLE = re.compile(r"^\*\*\[(?P<title>[^\]]+)\]\((?P<href>[^)\s]+)\)\*\*$")
STEP_TITLE = re.compile(r"^###\s+(?:\d+\.\s+)?(?P<title>.+?)\s*#*$")
LINK_ONLY = re.compile(r"^\[(?P<title>[^\]]+)\]\((?P<href>[^)\s]+)\)$")
LIST_LINK = re.compile(r"^[-*]\s+\[(?P<title>[^\]]+)\]\((?P<href>[^)\s]+)\)$")


def _target(href):
    if re.match(r"^[a-z]+://", href):
        return {"url": href}
    return {"path": href[2:] if href.startswith("./") else href}


def parse_body(markdown):
    """Parse the body into sections of {title, description, items}."""
    sections = []
    section = None
    item = None
    in_fence = False

    for raw in markdown.splitlines():
        line = raw.strip()
        if line.startswith(("```", "~~~")):
            in_fence = not in_fence
            continue
        if in_fence or not line or line.startswith("<"):
            continue

        if raw.startswith("## "):
            section = {"title": line[3:].strip(), "description": "", "items": []}
            sections.append(section)
            item = None
            continue
        if section is None:
            continue

        match = STEP_TITLE.match(line)
        if match:
            item = {"title": match["title"].strip(), "text": ""}
            section["items"].append(item)
            continue
        if line.startswith("#"):
            continue

        match = LINKED_TITLE.match(line)
        if match:
            item = {"title": match["title"], "text": "", **_target(match["href"])}
            section["items"].append(item)
            continue

        if item is None:
            section["description"] = " ".join(filter(None, [section["description"], line]))
            continue

        match = LIST_LINK.match(line)
        if match:
            item.setdefault("frameworks", []).append({"title": match["title"], **_target(match["href"])})
            continue
        match = LINK_ONLY.match(line)
        if match and "path" not in item and "url" not in item:
            item.update(cta=match["title"].rstrip(" →"), **_target(match["href"]))
            continue

        item["text"] = " ".join(filter(None, [item["text"], line]))

    for section in sections:
        for item in section["items"]:
            if "path" not in item and "url" not in item:
                log.warning("Home page: '%s > %s' has no link.", section["title"], item["title"])

    return sections


def _merge(sections, hints):
    if len(hints) != len(sections):
        log.warning(
            "Home page: the body has %d sections but the front matter has hints for %d.",
            len(sections),
            len(hints),
        )

    for index, section in enumerate(sections):
        hint = hints[index] if index < len(hints) and isinstance(hints[index], dict) else {}
        section["layout"] = hint.get("layout", "tiles")
        for key in ("featured", "eyebrow", "frameworks_label"):
            if key in hint:
                section[key] = hint[key]

        icons = hint.get("icons") or []
        if icons and len(icons) != len(section["items"]):
            log.warning(
                "Home page: section '%s' has %d items but %d icons.",
                section["title"],
                len(section["items"]),
                len(icons),
            )
        for item, icon in zip(section["items"], icons):
            item["icon"] = icon

        frameworks = [fw for item in section["items"] for fw in item.get("frameworks", [])]
        logos = hint.get("logos") or []
        if logos and len(logos) != len(frameworks):
            log.warning(
                "Home page: section '%s' has %d frameworks but %d logos.",
                section["title"],
                len(frameworks),
                len(logos),
            )
        for framework, logo in zip(frameworks, logos):
            framework["logo"] = logo

    return sections


def _links(sections):
    for section in sections:
        for item in section["items"]:
            yield section["title"], item
            for framework in item.get("frameworks", []):
                yield section["title"], framework


def on_page_markdown(markdown, page, config, files):
    if not page.meta or page.meta.get("template") != TEMPLATE:
        return markdown

    home = page.meta.get("home") or {}
    sections = _merge(parse_body(markdown), home.get("sections") or [])

    for where, item in _links(sections):
        path = item.get("path")
        if path and files.get_file_from_path(path) is None:
            log.warning(
                "Home page link '%s > %s' points to '%s', which is not a page in this site.",
                where,
                item["title"],
                path,
            )

    page.meta["home"] = {"sections": sections}
    return markdown
