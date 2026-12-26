"""Rebuild the public press index from the reviewed edition (PyMuPDF + Poppler)."""
import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

import fitz

ROOT = Path(__file__).resolve().parents[2]
REVIEWED_EDITION = 'e0ceabd4a727e01afe1d5c564bf112d91314f900da7820ef01b07d7d23fea9f2'

# Entries are tied to this specific edition. Use a short subject label for
# headlines containing names, potentially confusing figures or unrelated results.
SUBJECTS = {
    (17, 18, 19): '수영부 후원 업체의 활동과 지원 소식',
    (24,): '여수한려초 회장배 여자초등부 종합 3위와 3관왕 배출',
    (27,): '회장배 전국수영대회 전남 초등부 경기 결과',
    (61, 62): '제98회 동아수영대회 전남 선수단과 여자초등부 2관왕',
    (63,): '제74회 회장배 전국수영대회 결승 기록',
    (71,): '여수충무고 수영부 창단과 올림픽 국가대표 동문',
    (88,): '광양만배 유소년 수영대회 전남 선수들의 2관왕 소식',
    (90,): '광주·전남 선수단의 전국수영선수권대회 입상 소식',
    (103, 104): '제54회 소년체전 광주·전남 선수단의 종목별 결과',
    (117,): '여수충무고 수영부 창단식',
    (120, 123, 124, 126): '여수한려초의 대통령기 수영대회 성과',
    (139,): '여수시체육회의 소년체전 선수단 지원',
    (145,): '제53회 소년체전 광주·전남 다관왕 소식',
    (179,): '회장배 전국수영대회 입상자와 결승 기록',
    (208, 209, 210, 211, 212): '광양만배 여수문수중과 여수한려초 선수들의 경기 결과',
    (235, 236, 237): '동아수영대회 종목별 성적과 입상 선수 소식',
    (250, 251): 'MBC배 전국수영대회 종목별 결승 기록',
    (259,): '초등학교 전국수영대회 참가 선수들의 꿈',
    (266, 267, 268): '여수 고교 수영부 해체와 지역 선수의 진학 여건',
    (270,): '한려초 출신 국가대표의 아시안게임 출전 일정',
    tuple(range(272, 287)): '한려초 출신 수영 선수의 파리 올림픽 국가대표 선발과 출전',
}
LABELS = {i: label for ids, label in SUBJECTS.items() for i in ids}


def extract(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != REVIEWED_EDITION:
        raise ValueError('다른 판본입니다. 기사 번호와 실명 포함 제목을 먼저 검토하세요.')
    pages = subprocess.check_output(['pdftotext', '-layout', str(path), '-'], encoding='utf-8').split('\f')
    with fitz.open(path) as pdf:
        # A topic may span two pages. Read the count from the table of contents.
        topics = []
        for page in pages[1:3]:
            for line in page.splitlines():
                match = re.fullmatch(r'(?:20\d\d(?:–10)?\s+)?.*?\s{2,}(\d+)\s+\d+', line.strip())
                if match:
                    topics.extend([topics[-1] + 1 if topics else 1] * int(match[1]))
        official = {pdf[i].get_links()[0]['uri']: i + 1 for i in range(3, 10)}
        results = []
        for number in range(11, 45):
            links = [link for link in pdf[number-1].get_links() if link.get('uri')]
            urls = [link['uri'] for link in links if link['from'].x0 < 200]
            if urls != [link['uri'] for link in links if link['from'].x0 >= 400]:
                raise ValueError(f'{number}쪽 제목과 QR 링크 불일치')
            lines = pages[number-1].splitlines()
            ids = [i for i, line in enumerate(lines) if re.fullmatch(r'\d{3}', line.strip())]
            if len(ids) != len(urls):
                raise ValueError(f'{number}쪽 기사 수 불일치')
            for i, url in zip(ids, urls):
                no = int(lines[i])
                addr = urlsplit(url)
                meta = re.fullmatch(r'(.*?)\s+(20\d\d\.\d\d\.\d\d).*', lines[i-1].strip())
                if (not meta or no != len(results) + 1 or addr.scheme not in ('https', 'http')
                        or not addr.hostname or addr.username or addr.password):
                    raise ValueError(f'기사 {no}번을 확인하세요.')
                results.append(dict(no=no, topic=topics[no-1], page=number,
                                    published=date.fromisoformat(meta[2].replace('.', '-')).isoformat(),
                                    outlet=meta[1], title=LABELS.get(no, lines[i+1].strip()),
                                    url=url, releasePage=official.get(url)))
    if (len(results) != len(set(r['url'] for r in results)) or len(results) != 292
            or len(topics) != 292 or topics[-1] != 55 or len({r['outlet'] for r in results}) != 121
            or sum(bool(r['releasePage']) for r in results) != 7):
        raise ValueError('원문 수와 목차 집계 불일치')
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('pdf', type=Path)
    index = extract(parser.parse_args().pdf.resolve())
    data = ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in index)
    (ROOT / 'src/data/press-sources.json').write_text('[\n' + data + '\n]\n', encoding='utf8')
    print(len(index), 'articles')
