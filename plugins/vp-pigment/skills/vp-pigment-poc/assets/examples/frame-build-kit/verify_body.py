"""Compare a frame body read back from Pigment with the local build.

    py -3.12 -I verify_body.py <saved search_frames result file> <local body.js>

search_frames no longer returns bodySizeBytes (Dec 2026), so this read-back replaces the size check. After the
last update_frame_body chunk, call search_frames with the frame id. The body is too big to show inline, so
Claude Code saves the result to a file: pass that file here with the local build. It may be the raw JSON, or a list
of content blocks whose "text" holds the JSON.

Prints both byte sizes and the first 12 hex characters of each SHA-256, then MATCH. If they differ, it prints
the first differing spot from both sides and any /*@@P..@@*/ markers still in the live body, and exits with 1.
Proven on Norconsult (7 Dec 2026): the cockpit (114,337 bytes) and consultant's year (58,474 bytes) matched.
"""
import hashlib
import json
import re
import sys


def frames_from(obj):
    if isinstance(obj, dict) and 'frames' in obj:
        return obj['frames']
    if isinstance(obj, list):
        for block in obj:
            if isinstance(block, dict) and isinstance(block.get('text'), str):
                try:
                    got = frames_from(json.loads(block['text']))
                except ValueError:
                    continue
                if got:
                    return got
    if isinstance(obj, dict):
        for key in ('content', 'result', 'text'):
            if key in obj:
                val = obj[key]
                if isinstance(val, str):
                    try:
                        val = json.loads(val)
                    except ValueError:
                        continue
                got = frames_from(val)
                if got:
                    return got
    return None


if len(sys.argv) != 3:
    sys.exit('Usage: py -3.12 -I verify_body.py <saved search_frames result file> <local body.js>')
raw = open(sys.argv[1], encoding='utf-8').read()
try:
    data = json.loads(raw)
except ValueError:
    data = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
frames = frames_from(data)
if not frames:
    sys.exit('No frames found in ' + sys.argv[1])
live = frames[0]['body']
local = open(sys.argv[2], encoding='utf-8', newline='').read()
lb, ll = live.encode('utf-8'), local.encode('utf-8')
print('live  bytes %d sha %s' % (len(lb), hashlib.sha256(lb).hexdigest()[:12]))
print('local bytes %d sha %s' % (len(ll), hashlib.sha256(ll).hexdigest()[:12]))
if lb == ll:
    print('MATCH')
else:
    i = next((k for k in range(min(len(live), len(local))) if live[k] != local[k]), min(len(live), len(local)))
    print('DIFFER at char %d' % i)
    # %a, not %r: non-ASCII shows as \u escapes, so arrows and £ can't crash a cp1252 console
    print('live : %a' % live[max(0, i - 60):i + 60])
    print('local: %a' % local[max(0, i - 60):i + 60])
    print('markers left: %s' % re.findall(r'/\*@@P\d+@@\*/', live))
    sys.exit(1)
