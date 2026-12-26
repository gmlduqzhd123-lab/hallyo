"""Parse the 2026-12-22 edition using Poppler. Never publish the private output directory."""
import argparse
import datetime
import json
import os
import re
import subprocess
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PRIZES = ['1위', '2위', '3위', '최우수선수']


def parse(pdf):
    pages = subprocess.check_output(['pdftotext', '-layout', str(pdf), '-'], encoding='utf-8').split('\f')
    rows = []
    for page, content in enumerate(pages[4:], 5):
        meet = None
        for line in content.splitlines():
            title = ' '.join(line.split())
            if re.match(r'^20\d\d ', title):
                meet = re.sub(r' (?:전체 .*|\d+건)$', '', title[5:]).replace(' (계속)', '')
                year = int(title[:4])
                continue
            if not re.match(r'^20\d\d-\d{3} ', title):
                continue
            code, names, division, event, prize, *extra = re.split(r'\s{2,}', line.strip())
            members = [n.strip() for n in names.split(',')]
            if (not meet or int(code[:4]) != year or prize not in PRIZES
                    or not re.fullmatch(r'(?:자유형|접영|평영|배영|개인혼영|혼계영|계영) (?:50|100|200|400)m|특별상', event)
                    or len(members) != (4 if '계영' in event else 1)
                    or not all(re.fullmatch('[가-힣]{2,4}', n) for n in members)
                    or (prize == PRIZES[-1]) != (event == '특별상')):
                raise ValueError(code)
            stage = '본선' if '전국소년체육대회' in meet else '선발전' if '선발전' in meet else '일반'
            scope = '전국' if year <= 2018 or stage == '본선' else '지역'
            final_cs = race_date = None
            if extra:
                final, day = extra
                m, s, cs = map(int, re.fullmatch(r'(\d\d):([0-5]\d)\.(\d\d)', final).groups())
                final_cs = (60*m + s)*100 + cs
                race_date = datetime.date.fromisoformat(f"{year}-{day.replace('.', '-')}").isoformat()
            rows.append(dict(code=code, year=year, meet=meet, scope=scope, stage=stage, division=division,
                             event=event, prize=prize, members=members, race_date=race_date,
                             final_cs=final_cs, source_page=page))
    # Reconcile against the printed yearly and national medal tables before writing any files.
    years = {int(y): list(map(int, counts.split())) for y, counts in
             re.findall(r'^\s*(20\d\d)\s+((?:\d+[ \t]+){7}\d+)[ \t]+\d+(?:~\d+)?\s*$', pages[2], re.M)}
    if len(rows) != 470 or len({r['code'] for r in rows}) != 470 or len(years) != 13:
        raise ValueError('Unexpected PDF edition, duplicate or missing code')
    for year, expected in years.items():
        subset = [r for r in rows if r['year'] == year]
        relay = sum(len(r['members']) == 4 for r in subset)
        prizes = Counter(r['prize'] for r in subset)
        actual = [len({r['meet'] for r in subset}), len(subset), *[prizes[k] for k in PRIZES],
                  len(subset) - relay - prizes[PRIZES[-1]], relay]
        if actual != expected:
            raise ValueError(f'{year} {actual} != {expected}')
    if (Counter(r['prize'] for r in rows if r['stage'] == '본선') != {'1위': 1, '2위': 10, '3위': 6}
            or sum(r['scope'] == '전국' for r in rows) != 75
            or sum(r['final_cs'] is not None for r in rows) != 69):
        raise ValueError('Check national results and times')
    return rows


def public_summary(rows):
    # Explicit allowlist. Do not include names, dates, divisions, codes or times.
    meets = {}
    for r in rows:
        key = (r['year'], r['meet'])
        if key not in meets:
            meets[key] = {k: r[k] for k in ('year', 'meet', 'scope', 'stage')}
            meets[key]['events'] = {}
        counts = meets[key]['events'].setdefault(r['event'], [0, 0, 0, 0])
        counts[PRIZES.index(r['prize'])] += 1
    return [dict(m, events=[dict(event=k, counts=v) for k, v in m['events'].items()]) for m in meets.values()]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('pdf', type=Path)
    parser.add_argument('private_dir', type=Path)
    args = parser.parse_args()
    dest = args.private_dir.resolve()
    if dest.is_relative_to(ROOT):
        parser.error('Save private data outside the repository')
    rows = parse(args.pdf.resolve())
    summary = public_summary(rows)
    data = json.dumps(rows, ensure_ascii=False)
    schema = (ROOT / 'supabase/manual/2026-12-22_swim_awards.sql').read_text()
    sql = f"""-- 실명 포함 / 관리자 전용. 같은 코드의 기존 데이터가 다르면 전체 취소합니다.
begin;
{schema}
create temp table incoming_awards on commit drop as
  select * from jsonb_populate_recordset(null::public.swim_awards, '{data.replace("'", "''")}'::jsonb);
insert into public.swim_awards select * from incoming_awards on conflict (code) do nothing;
do $check$
begin
  if (select count(*) from public.swim_awards) <> 470 or
     exists (select * from incoming_awards except select * from public.swim_awards) then
    raise exception '수상 명세 불일치. 원본 및 기존 코드를 확인하세요.';
  end if;
end $check$;
commit;
"""
    os.umask(0o077)
    dest.mkdir(parents=True, exist_ok=True)
    (dest / 'awards.json').write_text(data)
    (dest / 'import-awards.sql').write_text(sql)
    safe = ',\n'.join('  ' + json.dumps(m, ensure_ascii=False) for m in summary)
    (ROOT / 'src/data/awards.json').write_text('[\n' + safe + '\n]\n')
    print(len(rows), 'awards,', len(summary), 'meets,', sum(len(r['members']) for r in rows), 'participations')


if __name__ == '__main__':
    main()
