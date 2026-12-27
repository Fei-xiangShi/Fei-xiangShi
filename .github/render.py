import json
import subprocess
from collections import Counter
from html import escape
from math import tau
from pathlib import Path
from xml.etree import ElementTree


def api(endpoint):
    return json.loads(subprocess.check_output(['gh', 'api', endpoint]))


def search_count(kind, query):
    result = api(f'search/{kind}?q={query}+is:public&per_page=1')
    if result['incomplete_results']:
        raise RuntimeError('Incomplete search results')
    return result['total_count']


def rank(commits, prs, issues, reviews, stars, followers):
    activity = sum(weight * (1 - 2 ** (-count / median)) for count, median, weight in [
        (commits, 1000, 2), (prs, 50, 3), (issues, 25, 1), (reviews, 2, 1),
    ])
    score = 100 * (activity + 4 * stars / (stars + 50) + followers / (followers + 10)) / 12
    grades = ['S', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C']
    thresholds = [99, 87.5, 75, 62.5, 50, 37.5, 25, 12.5, 0]
    return next(grade for grade, minimum in zip(grades, thresholds) if score >= minimum), score


def render(filename, title, rows, rating=None):
    elements = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="200" viewBox="0 0 420 200">',
        '<rect width="420" height="200" rx="10" fill="#141321"/>',
        '<g font-family="Verdana, sans-serif" font-weight="600" font-size="14">',
        f'<text x="24" y="34" font-size="19" fill="#fe428e">{title}</text>',
    ]
    if rating:
        grade, score = rating
        elements.extend([
            '<circle cx="339" cy="111" r="49" fill="none" stroke="#48203f" stroke-width="7"/>',
            f'<circle cx="339" cy="111" r="49" fill="none" stroke="#fe428e" stroke-width="7" stroke-linecap="round" stroke-dasharray="{tau*49*score/100:.2f} {tau*49:.2f}" transform="rotate(-90 339 111)"/>',
            f'<text x="339" y="122" text-anchor="middle" font-size="32" fill="#a9fef7">{grade}</text>',
        ])
    colors = {'Rust': '#dea584', 'Kotlin': '#a97bff', 'JavaScript': '#f1e05a',
              'HTML': '#e34c26', 'Python': '#499bd5', 'TypeScript': '#3178c6'}
    for index, (label, value) in enumerate(rows):
        baseline = 65 + index * 28
        color = '#f8d847' if rating else colors.get(label, '#a9fef7')
        if not rating:
            elements.extend([
                f'<rect x="146" y="{baseline-9}" width="182" height="9" rx="4.5" fill="#302b43"/>',
                f'<rect x="146" y="{baseline-9}" width="{182*value:.2f}" height="9" rx="4.5" fill="{color}"/>',
            ])
            value = f'{value:.1%}'
        elements.extend([
            f'<circle cx="29" cy="{baseline - 5}" r="4" fill="{color}"/>',
            f'<text x="45" y="{baseline}" fill="#a9fef7">{escape(label)}</text>',
            f'<text x="{249 if rating else 394}" y="{baseline}" text-anchor="end" fill="#fff">{value}</text>',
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

stars = sum(repo['stargazers_count'] for repo in repositories)
commits = search_count('commits', f'author:{owner}')
prs = search_count('issues', f'author:{owner}+is:pr')
issues = search_count('issues', f'author:{owner}+is:issue')
reviews = search_count('issues', f'reviewed-by:{owner}+is:pr')
render('github-stats.svg', 'GitHub Stats', [
    ('Stars earned', stars),
    ('Total commits', commits),
    ('Pull requests', prs),
    ('Issues opened', issues),
    ('Followers', profile['followers']),
], rank(commits, prs, issues, reviews, stars, profile['followers']))
render('top-langs.svg', 'Most Used Languages', [
    (name, size / languages.total()) for name, size in languages.most_common(5)
])
