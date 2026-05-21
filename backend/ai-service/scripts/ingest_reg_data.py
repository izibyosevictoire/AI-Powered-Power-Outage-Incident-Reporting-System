from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

import pandas as pd
import requests
from bs4 import BeautifulSoup


BASE = "https://www.reg.rw"
OUTAGE_BASE = f"{BASE}/customer-service/power-outages/listing"
REPORTS_PAGE = f"{BASE}/public-information/reports-plans/"
OUTPUT_DIR = Path(__file__).resolve().parents[1] / "data" / "external"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


@dataclass
class OutageRow:
    date: str
    time: str
    district_affected: str
    sector_areas: str
    reason: str
    status: str
    source_page: int


def fetch_html(url: str) -> str:
    response = requests.get(url, timeout=30)
    response.raise_for_status()
    return response.text


def parse_outage_page(page_num: int) -> list[OutageRow]:
    url = f"{OUTAGE_BASE}/{page_num}/"
    soup = BeautifulSoup(fetch_html(url), "lxml")
    table = soup.find("table")
    if table is None:
        return []
    body = table.find("tbody")
    if body is None:
        return []
    rows: list[OutageRow] = []
    for tr in body.find_all("tr"):
        cells = [td.get_text(" ", strip=True) for td in tr.find_all("td")]
        if len(cells) < 6:
            continue
        rows.append(
            OutageRow(
                date=cells[0],
                time=cells[1],
                district_affected=cells[2],
                sector_areas=cells[3],
                reason=cells[4],
                status=cells[5],
                source_page=page_num,
            )
        )
    return rows


def extract_reports_links() -> list[dict[str, str]]:
    soup = BeautifulSoup(fetch_html(REPORTS_PAGE), "lxml")
    links = []
    for a in soup.select("a[href]"):
        href = a.get("href", "").strip()
        title = a.get_text(" ", strip=True)
        if not href or not title:
            continue
        if href.startswith("/"):
            href = BASE + href
        if "/fileadmin/" in href:
            links.append({"title": title, "url": href})
    return links


def save_outages(rows: Iterable[OutageRow]) -> Path:
    df = pd.DataFrame([r.__dict__ for r in rows])
    path = OUTPUT_DIR / "reg_outages_history.csv"
    df.to_csv(path, index=False)
    return path


def save_reports(links: list[dict[str, str]]) -> Path:
    df = pd.DataFrame(links)
    path = OUTPUT_DIR / "reg_reports_links.csv"
    df.to_csv(path, index=False)
    return path


def main() -> None:
    all_rows: list[OutageRow] = []
    for page in range(1, 13):
        parsed = parse_outage_page(page)
        if not parsed:
            continue
        all_rows.extend(parsed)
    outage_path = save_outages(all_rows)
    reports_path = save_reports(extract_reports_links())
    print(f"Saved outages -> {outage_path}")
    print(f"Saved report links -> {reports_path}")
    print(f"Rows ingested: {len(all_rows)}")


if __name__ == "__main__":
    main()
