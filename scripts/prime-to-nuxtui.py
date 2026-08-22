#!/usr/bin/env python3
"""
One-off codemod that rewrites the mechanical part of the PrimeVue -> Nuxt UI
migration (buttons, inputs, switches, badges, icons, tooltips).

Components with a completely different API (Menu, Tabs, DataTable, FileUpload,
SelectButton, Drawer/Dialog, ScrollPanel) are migrated by hand.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

SEVERITY = {
    "secondary": "neutral",
    "contrast": "neutral",
    "": "neutral",
    "help": "primary",
    "primary": "primary",
    "success": "success",
    "info": "info",
    "warn": "warning",
    "warning": "warning",
    "danger": "error",
    "error": "error",
}
SIZES = {"small": "sm", "large": "lg", "normal": "md", "": "sm"}

DQ = '"'
SQ = "'"


class State:
    def __init__(self):
        self.need_pi_icon = False


def pi_expr(value):
    """Turn an attribute value containing `pi pi-xxx` names into a bare name."""
    spin = "pi-spin" in value
    cleaned = re.sub(r"pi\s+pi-([a-z0-9-]+)", r"\1", value)
    cleaned = re.sub(r"\bpi-spin\b", "", cleaned)
    cleaned = re.sub(r"\bpi-([a-z0-9-]+)", r"\1", cleaned)
    cleaned = re.sub(r"\bpi\b", "", cleaned)
    return cleaned.strip(), spin


def split_attrs(raw):
    """Split a tag's attribute string into a list of (name, value|None)."""
    attrs = []
    i, n = 0, len(raw)
    while i < n:
        if raw[i].isspace():
            i += 1
            continue
        m = re.match(r"([@:#a-zA-Z0-9_.\-\[\]]+)", raw[i:])
        if not m:
            i += 1
            continue
        name = m.group(1)
        i += m.end()
        j = i
        while j < n and raw[j].isspace():
            j += 1
        if j < n and raw[j] == "=":
            i = j + 1
            while i < n and raw[i].isspace():
                i += 1
            quote = raw[i] if i < n and raw[i] in (DQ, SQ) else None
            if quote:
                k = raw.find(quote, i + 1)
                if k == -1:
                    k = n
                value = raw[i + 1:k]
                i = k + 1
            else:
                m2 = re.match(r"[^\s>]+", raw[i:])
                value = m2.group(0) if m2 else ""
                i += len(value)
            attrs.append((name, value))
        else:
            attrs.append((name, None))
    return attrs


def render_attrs(attrs):
    out = []
    for name, value in attrs:
        out.append(name if value is None else name + "=" + DQ + value + DQ)
    return (" " + " ".join(out)) if out else ""


def find_tag_end(text, i):
    """Return the index just after the `>` closing the tag starting at i."""
    n = len(text)
    j = i
    while j < n:
        c = text[j]
        if c in (DQ, SQ):
            k = text.find(c, j + 1)
            j = (k + 1) if k != -1 else n
            continue
        if c == ">":
            return j + 1
        j += 1
    return n


TOOLTIP_RE = re.compile(r"v-tooltip(?:\.[\w.]+)?=" + DQ + "([^" + DQ + "]*)" + DQ)


def normalize_tooltip(expr):
    """PrimeVue tooltips accept `{ value: 'x' }`; Nuxt UI expects a plain string."""
    expr = expr.strip()
    m = re.match(r"^\{\s*value\s*:\s*(.+?)\s*\}$", expr, re.S)
    if m:
        return m.group(1).strip().rstrip(",")
    return expr


def convert_button_attrs(attrs, state):
    res = []
    classes = []
    for name, value in attrs:
        if value is None:
            if name == "text":
                res.append(("variant", "ghost"))
            elif name == "outlined":
                res.append(("variant", "outline"))
            elif name == "plain":
                res.append(("variant", "ghost"))
            elif name == "link":
                res.append(("variant", "link"))
            elif name == "rounded":
                classes.append("rounded-full")
            elif name in ("raised", "fluid"):
                continue
            else:
                res.append((name, None))
            continue

        if name == "severity":
            res.append(("color", SEVERITY.get(value, "neutral")))
        elif name == ":severity":
            res.append((":color", value))
        elif name == "size":
            res.append(("size", SIZES.get(value, value)))
        elif name in ("icon", ":icon"):
            expr, spin = pi_expr(value)
            if name == "icon":
                expr = SQ + expr + SQ
            state.need_pi_icon = True
            res.append((":icon", "piIcon(" + expr + ")"))
            if spin:
                classes.append("animate-spin")
        elif name == "iconPos":
            if value == "right":
                res.append(("trailing", None))
        elif name == "class":
            classes.append(value)
        elif name in ("variant",) and value in ("text", "outlined"):
            res.append(("variant", "ghost" if value == "text" else "outline"))
        else:
            res.append((name, value))

    if classes:
        res = [a for a in res if a[0] != "class"]
        res.append(("class", " ".join(classes)))
    return res


def convert_buttons(text, state):
    """Rewrite every `<Button>` element into `<UButton>`, wrapping it into a
    `<UTooltip>` when the PrimeVue `v-tooltip` directive was used."""
    out = []
    i = 0
    pattern = re.compile(r"<Button(?=[\s/>])")
    while True:
        m = pattern.search(text, i)
        if not m:
            out.append(text[i:])
            break
        out.append(text[i:m.start()])
        tag_end = find_tag_end(text, m.start())
        tag = text[m.start():tag_end]
        self_closing = tag.rstrip().endswith("/>")
        raw = tag[len("<Button"):(-2 if self_closing else -1)]

        tooltip = None
        tm = TOOLTIP_RE.search(raw)
        if tm:
            tooltip = tm.group(1)
            raw = TOOLTIP_RE.sub("", raw)

        attrs = convert_button_attrs(split_attrs(raw), state)

        # `v-if` / `v-else` / `v-for` must stay on the outermost element,
        # so they move onto the UTooltip wrapper when there is one.
        wrapper_attrs = []
        if tooltip:
            keep = []
            for name, value in attrs:
                if name in ("v-if", "v-else-if", "v-else", "v-for", "v-show"):
                    wrapper_attrs.append((name, value))
                else:
                    keep.append((name, value))
            attrs = keep

        new_tag = "<UButton" + render_attrs(attrs) + (" />" if self_closing else ">")

        if self_closing:
            body, closing, next_i = "", "", tag_end
        else:
            close_idx = text.find("</Button>", tag_end)
            if close_idx == -1:
                body, closing, next_i = "", "", tag_end
            else:
                body = text[tag_end:close_idx]
                closing = "</UButton>"
                next_i = close_idx + len("</Button>")

        element = new_tag + body + closing
        if tooltip:
            element = ("<UTooltip" + render_attrs(wrapper_attrs)
                       + " :text=" + DQ + normalize_tooltip(tooltip) + DQ + ">"
                       + element + "</UTooltip>")
        out.append(element)
        i = next_i
    return "".join(out)


SIMPLE_TAGS = {
    "InputText": "UInput",
    "Textarea": "UTextarea",
    "ToggleSwitch": "USwitch",
    "Checkbox": "UCheckbox",
    "Tag": "UBadge",
    "Badge": "UBadge",
    "Avatar": "UAvatar",
    "ButtonGroup": "UFieldGroup",
    "Message": "UAlert",
    "Divider": "USeparator",
    "Card": "UCard",
}


def convert_simple(text, state):
    for old, new in SIMPLE_TAGS.items():
        out = []
        i = 0
        pattern = re.compile(r"<" + old + r"(?=[\s/>])")
        while True:
            m = pattern.search(text, i)
            if not m:
                out.append(text[i:])
                break
            out.append(text[i:m.start()])
            tag_end = find_tag_end(text, m.start())
            tag = text[m.start():tag_end]
            self_closing = tag.rstrip().endswith("/>")
            raw = tag[len(old) + 1:(-2 if self_closing else -1)]

            attrs = []
            for name, value in split_attrs(raw):
                if value is None:
                    if name in ("binary", "raised", "toggleable", "fluid", "rounded"):
                        continue
                    attrs.append((name, None))
                    continue
                if name == "severity":
                    attrs.append(("color", SEVERITY.get(value, "neutral")))
                elif name == ":severity":
                    attrs.append((":color", value))
                elif name == "size":
                    attrs.append(("size", SIZES.get(value, value)))
                elif name == "inputId":
                    attrs.append(("id", value))
                elif name == "value" and old in ("Tag", "Badge"):
                    attrs.append(("label", value))
                elif name == ":value" and old in ("Tag", "Badge"):
                    attrs.append((":label", value))
                elif name == "image" and old == "Avatar":
                    attrs.append(("src", value))
                elif name == ":image" and old == "Avatar":
                    attrs.append((":src", value))
                elif name == "shape":
                    continue
                elif name == "rows":
                    attrs.append((":rows", value))
                elif name in ("icon", ":icon"):
                    expr, _ = pi_expr(value)
                    if name == "icon":
                        expr = SQ + expr + SQ
                    state.need_pi_icon = True
                    attrs.append((":icon", "piIcon(" + expr + ")"))
                else:
                    attrs.append((name, value))

            out.append("<" + new + render_attrs(attrs) + (" />" if self_closing else ">"))
            i = tag_end
        text = "".join(out)
        text = text.replace("</" + old + ">", "</" + new + ">")
    return text


def convert_i_icons(text, state):
    def repl(m):
        cls = m.group(1)
        expr, spin = pi_expr(cls)
        extra = [c for c in cls.split() if c != "pi" and not c.startswith("pi-")]
        state.need_pi_icon = True
        klass = " ".join(extra + (["animate-spin"] if spin else []))
        attr = (" class=" + DQ + klass + DQ) if klass else ""
        return "<UIcon :name=" + DQ + "piIcon(" + SQ + expr + SQ + ")" + DQ + attr + " />"

    return re.sub(
        r"<i\s+class=" + DQ + r"([^" + DQ + r"]*\bpi\b[^" + DQ + r"]*)" + DQ + r"\s*(?:/>|>\s*</i>)",
        repl,
        text,
    )


def ensure_import(text, state):
    if not state.need_pi_icon or "piIcon(" not in text:
        return text
    if re.search(r"import\s*\{[^}]*\bpiIcon\b[^}]*\}\s*from", text):
        return text
    m = re.search(r"<script[^>]*>\n", text)
    if not m:
        return text
    line = 'import { piIcon } from "src/ui/icons";\n'
    return text[:m.end()] + line + text[m.end():]


def process(path):
    original = path.read_text(encoding="utf-8")
    state = State()
    text = convert_buttons(original, state)
    text = text.replace("</Button>", "</UButton>")
    text = convert_simple(text, state)
    text = convert_i_icons(text, state)
    text = ensure_import(text, state)
    if text != original:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def main(paths):
    changed = [str(p) for p in paths if process(Path(p))]
    print("\n".join(changed))
    print(str(len(changed)) + " file(s) changed")


if __name__ == "__main__":
    args = sys.argv[1:]
    main(args if args else sorted(SRC.rglob("*.vue")))
