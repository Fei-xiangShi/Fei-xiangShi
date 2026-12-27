import json
import subprocess
from collections import Counter
from html import escape
from pathlib import Path
from xml.etree import ElementTree


def api(endpoint):
    return json.loads(subprocess.check_output(['gh', 'api', endpoint]))


def render(filename, title, rows):
    elements = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="200" viewBox="0 0 420 200">',
        '<rect width="420" height="200" rx="10" fill="#141321"/>',
        '<g font-family="Verdana, sans-serif" font-weight="600" font-size="14">',
        f'<text x="24" y="34" font-size="19" fill="#fe428e">{title}</text>',
    ]
    for index, (label, value) in enumerate(rows):
        baseline = 65 + index * 28
        elements.extend([
            f'<circle cx="29" cy="{baseline - 5}" r="4" fill="#f8d847"/>',
            f'<text x="45" y="{baseline}" fill="#a9fef7">{escape(label)}</text>',
            f'<text x="394" y="{baseline}" text-anchor="end" fill="#fff">{value}</text>',
        ])
    svg = '\n'.join([*elements, '</g></svg>', ''])
    ElementTree.fromstring(svg)
    output = Path('assets/stats')
    output.mkdir(parents=True, exist_ok=True)
    (output / filename).write_text(svg, encoding='utf-8')


owner = 'Fei-xiangShi'
profile = api(f'users/{owner}')
repositories = []
for page in range(1, profile['public_repos'] // 100 + 2):
    batch = api(f'users/{owner}/repos?type=owner&per_page=100&page={page}')
    repositories.extend(repo for repo in batch if not repo['fork'] and not repo['private'])
    if len(batch) < 100:
        break

languages = Counter()
for repo in repositories:
    languages.update(api(f"repos/{repo['full_name']}/languages"))
if not languages:
    raise RuntimeError('No public language data; keeping existing cards')

render('github-stats.svg', 'GitHub Stats', [
    ('Public repositories', profile['public_repos']),
    ('Original repositories', len(repositories)),
    ('Stars earned', sum(repo['stargazers_count'] for repo in repositories)),
    ('Forks received', sum(repo['forks_count'] for repo in repositories)),
    ('Followers', profile['followers']),
])
render('top-langs.svg', 'Most Used Languages', [
    (name, f'{size / languages.total():.1%}') for name, size in languages.most_common(5)
])
