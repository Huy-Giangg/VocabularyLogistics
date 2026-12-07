import json
import re
from pathlib import Path
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTContainer, LTRect, LTTextContainer, LTTextLine

COL_RANGES = {
    "term": (60.0, 181.8),
    "ipa": (181.8, 256.3),
    "meaning": (256.3, 378.4),
    "example": (378.4, 515.3),
    "checkbox": (515.3, 560.0),
}


def iter_chars(container):
    for child in container:
        if isinstance(child, LTChar):
            yield child
        elif isinstance(child, LTContainer):
            yield from iter_chars(child)


def reconstruct_cell_text(chars):
    if not chars:
        return ""
    # Cluster characters into visual lines by y0
    sorted_by_y = sorted(chars, key=lambda c: (-c.y0, c.x0))
    lines = []
    for ch in sorted_by_y:
        if not lines:
            lines.append([ch])
            continue
        ref_y = lines[-1][0].y0
        if abs(ch.y0 - ref_y) < 3.0:
            lines[-1].append(ch)
        else:
            lines.append([ch])

    line_texts = []
    for line_chars in lines:
        line_chars.sort(key=lambda c: c.x0)
        parts = []
        prev = None
        for ch in line_chars:
            txt = ch.get_text()
            if prev is not None:
                gap = ch.x0 - prev.x1
                threshold = max(1.2, 0.22 * (prev.size or 9.0))
                if gap > threshold and not (parts and parts[-1].endswith(" ")) and not txt.startswith(" "):
                    parts.append(" ")
            parts.append(txt)
            prev = ch
        line_str = re.sub(r"\s+", " ", "".join(parts)).strip()
        if line_str:
            line_texts.append(line_str)

    if not line_texts:
        return ""

    # Join wrapped lines: preserve hyphenated words without extra space when line ends with '-'
    merged = line_texts[0]
    for nxt in line_texts[1:]:
        if merged.endswith("-") and not merged.endswith(" -"):
            merged = merged + nxt
        else:
            merged = merged + " " + nxt
    return re.sub(r"\s+", " ", merged).strip()


def extract_abbreviation(term: str):
    # Check parentheses e.g. "Consignee (Cnee)", "Bill of Lading (B/L)", "FCL (Full Container Load)"
    m_lead = re.match(r"^([A-Z0-9/&]{2,10})\s*\(([^)]+)\)$", term)
    if m_lead:
        return m_lead.group(1).strip()

    m_paren = re.search(r"\(([^)]+)\)", term)
    if m_paren:
        inner = m_paren.group(1).strip()
        # Keep short/standard abbreviations
        if len(inner) <= 12 and (" " not in inner or "/" in inner or inner.isupper()):
            return inner
    return None


def build_accepted_answers(term: str, abbreviation):
    answers = set()

    def add_variant(v: str):
        v_clean = re.sub(r"\s+", " ", v).strip()
        if v_clean:
            answers.add(v_clean.lower())

    add_variant(term)
    if abbreviation:
        add_variant(abbreviation)

    # Without parenthetical
    no_paren = re.sub(r"\([^)]*\)", "", term).strip()
    add_variant(no_paren)

    # Inside parenthetical
    for inner in re.findall(r"\(([^)]+)\)", term):
        add_variant(inner)

    # Slash-separated options e.g. "Carrier / Shipping line" or "B/L" (keep B/L intact, split spaced slashes)
    for part in re.split(r"\s+/\s+", no_paren):
        add_variant(part)

    for part in re.split(r"\s+/\s+", term):
        cleaned = re.sub(r"\([^)]*\)", "", part).strip()
        add_variant(cleaned)

    return sorted(answers)


def extract_pdf(pdf_path: Path):
    days_meta = {}
    day_headers_ordered = []
    raw_rows = []

    current_day = None

    for pno, layout in enumerate(extract_pages(str(pdf_path)), 1):
        # Extract text lines with coordinates to locate day headers and subtitles
        text_lines = []
        for elem in layout:
            if isinstance(elem, LTTextContainer):
                for line in elem:
                    if isinstance(line, LTTextLine):
                        t = re.sub(r"\s+", " ", line.get_text()).strip()
                        if t:
                            text_lines.append((line.y0, line.x0, t))
        text_lines.sort(key=lambda item: (-item[0], item[1]))

        page_day_markers = []
        for idx, (y0, x0, txt) in enumerate(text_lines):
            m = re.match(r"^NGÀY\s+(\d+):\s*(.+?)\s*\(([^)]+)\)\s*$", txt)
            if m:
                day_num = int(m.group(1))
                title_vi = m.group(2).strip()
                title_en = m.group(3).strip()
                # Subtitle is the next line just below y0 (within ~25pt)
                desc = ""
                for ny0, nx0, ntxt in text_lines[idx + 1:]:
                    if 0 < (y0 - ny0) < 25 and nx0 < 100 and not ntxt.startswith("Thuật ngữ / Viết tắt"):
                        desc = ntxt
                        break
                days_meta[day_num] = {
                    "day": day_num,
                    "week": 1 if day_num <= 7 else 2,
                    "titleVi": title_vi,
                    "titleEn": title_en,
                    "description": desc,
                }
                day_headers_ordered.append(day_num)
                page_day_markers.append((y0, day_num))

        # Collect row y-bands from table cell rects
        band_set = set()
        for elem in layout:
            if isinstance(elem, LTRect):
                h = elem.y1 - elem.y0
                w = elem.x1 - elem.x0
                if 15.0 < h < 60.0 and w > 50.0:
                    band_set.add((round(elem.y0, 1), round(elem.y1, 1)))

        # Sort bands top-to-bottom
        bands = sorted(band_set, key=lambda b: -b[0])
        # Merge near-duplicate bands if any
        merged_bands = []
        for y0, y1 in bands:
            if merged_bands and abs(y0 - merged_bands[-1][0]) < 2.0 and abs(y1 - merged_bands[-1][1]) < 2.0:
                continue
            merged_bands.append((y0, y1))

        all_chars = list(iter_chars(layout))

        for y0, y1 in merged_bands:
            # Determine which day this band belongs to on this page
            # If there are day headers above this row on the current page, pick the closest one above y1
            assigned_day = current_day
            above_markers = [d for (my, d) in page_day_markers if my > y0]
            if above_markers:
                # page_day_markers is sorted top-down, so the last one above y0 is the closest above
                assigned_day = above_markers[-1]
            current_day = assigned_day

            row_chars = {k: [] for k in COL_RANGES}
            for ch in all_chars:
                cx = (ch.x0 + ch.x1) / 2.0
                cy = (ch.y0 + ch.y1) / 2.0
                if (y0 - 0.5) <= cy <= (y1 + 0.5):
                    for col_name, (xmin, xmax) in COL_RANGES.items():
                        if xmin <= cx < xmax:
                            row_chars[col_name].append(ch)
                            break

            checkbox_txt = reconstruct_cell_text(row_chars["checkbox"])
            if "☐" not in checkbox_txt:
                continue

            term = reconstruct_cell_text(row_chars["term"])
            ipa = reconstruct_cell_text(row_chars["ipa"])
            meaning = reconstruct_cell_text(row_chars["meaning"])
            example = reconstruct_cell_text(row_chars["example"])

            raw_rows.append({
                "page": pno,
                "day": assigned_day,
                "term": term,
                "ipa": ipa,
                "meaning": meaning,
                "example": example,
            })

    # Assemble days 1..15
    days_list = []
    word_id = 1
    for d in range(1, 16):
        assert d in days_meta, f"Missing metadata for Day {d}"
        day_rows = [r for r in raw_rows if r["day"] == d]
        assert len(day_rows) == 10, f"Day {d} expected 10 words, got {len(day_rows)}"
        words = []
        for idx_in_day, r in enumerate(day_rows, 1):
            abbr = extract_abbreviation(r["term"])
            words.append({
                "id": word_id,
                "day": d,
                "indexInDay": idx_in_day,
                "term": r["term"],
                "abbreviation": abbr,
                "ipa": r["ipa"],
                "meaning": r["meaning"],
                "example": r["example"],
                "acceptedAnswers": build_accepted_answers(r["term"], abbr),
            })
            word_id += 1
        days_list.append({
            **days_meta[d],
            "words": words,
        })

    dataset = {
        "title": "150 Từ Vựng Logistics Cốt Lõi (15 Ngày)",
        "subtitle": "Bao quát toàn bộ nghiệp vụ từ A–Z • Mỗi ngày 10 từ vựng thực chiến kèm ví dụ ngữ cảnh chuẩn ngành",
        "days": days_list,
    }
    return dataset


def verify_dataset(dataset):
    days = dataset["days"]
    assert len(days) == 15, f"Expected 15 days, got {len(days)}"
    total_words = 0
    for day_obj in days:
        d = day_obj["day"]
        assert day_obj["week"] == (1 if d <= 7 else 2)
        assert day_obj["titleVi"] and day_obj["titleEn"] and day_obj["description"], f"Empty header info in Day {d}"
        assert len(day_obj["words"]) == 10, f"Day {d} has {len(day_obj['words'])} words"
        for w in day_obj["words"]:
            total_words += 1
            for field in ("term", "ipa", "meaning", "example"):
                val = w[field]
                assert val and isinstance(val, str), f"Empty {field} in word {w['id']}"
                assert "☐" not in val, f"Stray checkbox in word {w['id']} {field}: {val}"
            # Ensure no broken hyphen spaces inside terms or examples like 'cut- off'
            assert "- " not in w["term"] or " - " in w["term"], f"Broken hyphen in term: {w['term']}"
            assert "- " not in w["example"] or " - " in w["example"], f"Broken hyphen in example: {w['example']}"

    assert total_words == 150, f"Expected 150 words, got {total_words}"
    print(f"VERIFIED: {len(days)} days, {total_words} words, all assertions passed.")

    # Spot checks
    d1 = days[0]["words"]
    print("\n--- Spot check Day 1 #1-5 ---")
    for w in d1[:5]:
        print(w["id"], w["term"], "|", w["ipa"], "|", w["meaning"], "|", w["example"])

    d2 = days[1]["words"]
    print("\n--- Spot check Day 2 #1-3 (page break) ---")
    for w in d2[:3]:
        print(w["id"], w["term"], "|", w["ipa"], "|", w["meaning"], "|", w["example"])

    print("\n--- Spot check Day 5 #6 (cut-off) ---")
    w56 = days[4]["words"][5]
    print(w56["id"], w56["term"], "|", w56["example"])

    print("\n--- Spot check Day 14 #10 (Port-to-Port) ---")
    w1410 = days[13]["words"][9]
    print(w1410["id"], w1410["term"], "|", w1410["example"])

    print("\n--- Spot check Day 15 #3 (Loss / Pilferage) ---")
    w153 = days[14]["words"][2]
    print(w153["id"], w153["term"], "|", w153["ipa"], "|", w153["meaning"], "|", w153["example"])


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    pdf_path = root / "abc.pdf"
    out_path = root / "src" / "data" / "vocab.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    data = extract_pdf(pdf_path)
    verify_dataset(data)
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSaved {out_path}")
