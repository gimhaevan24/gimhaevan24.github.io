# 네이버 블로그에서 후기 글을 가져와 reviews.json 에 쌓아요.
# 후기 글: 블로그 카테고리가 "이동후기" 또는 "고객님들후기"인 글만. (제목에 "후기"가 있어도 맛집·여행 글은 안 가져와요)
import html, json, re, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

FEED = 'https://rss.blog.naver.com/gimhaeairpot.xml'
CATEGORIES = ('이동후기', '고객님들후기')
OUT = Path(__file__).resolve().parent.parent / 'reviews.json'

def main():
    req = urllib.request.Request(FEED, headers={'User-Agent': 'Mozilla/5.0'})
    items = ET.fromstring(urllib.request.urlopen(req, timeout=30).read()).find('channel').findall('item')
    if not items:
        raise SystemExit('블로그 글을 읽지 못했어요')
    found, dates = {}, []
    for i in items:
        date = parsedate_to_datetime(i.findtext('pubDate')).strftime('%Y-%m-%d')
        dates.append(date)
        title = (i.findtext('title') or '').strip()
        if (i.findtext('category') or '').strip() not in CATEGORIES:
            continue
        link = i.findtext('link').split('?')[0]
        desc = i.findtext('description') or ''
        img = re.search(r'<img[^>]+src="([^"]+)"', desc)
        text = ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', desc)).split()).rstrip('. ')
        text = re.sub(r'^안녕하세요.{0,60}?유니입니다[.\s]*', '', text)  # 첫 인사말은 빼요
        found[link] = {'title': title, 'link': link, 'date': date,
                       'image': img.group(1) if img else '', 'text': text[:90]}
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else []
    # 최근 글 목록에서 사라진(지웠거나 제목을 바꾼) 글은 빼고, 오래되어 밀려난 글은 남겨요.
    oldest = min(dates)
    merged = {r['link']: r for r in old if r['date'] <= oldest}
    merged.update(found)
    out = sorted(merged.values(), key=lambda r: (r['date'], r['link']), reverse=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(out), '건')

if __name__ == '__main__':
    main()
