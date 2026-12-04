"""Write the Orgvue board banner and section-tile SVGs into the image hosting repo."""
import io, os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
P, P2, P3, C, TINT, CTINT, W = '#482A7D', '#7A5BB8', '#B9A6E0', '#EA5D5F', '#EFE9F8', '#FDE8E8', '#FFFFFF'

def tile(name, label, bg, body):
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" role="img" aria-label="%s">'
           '<rect x="4" y="4" width="88" height="88" rx="22" fill="%s"/>'
           '<g transform="translate(18 18)">%s</g></svg>\n') % (label, bg, body)
    io.open(os.path.join(OUT, 'tile-%s.svg' % name), 'w', encoding='utf-8', newline='\n').write(svg)

# each icon is drawn in a 60x60 box
tile('bridge', 'ARR bridge', TINT,
     '<rect x="4" y="32" width="11" height="24" rx="3" fill="%s"/><rect x="20" y="22" width="11" height="34" rx="3" fill="%s"/><rect x="36" y="12" width="11" height="44" rx="3" fill="%s"/>'
     '<path d="M4 20 C 20 20, 30 6, 54 6" fill="none" stroke="%s" stroke-width="4.5" stroke-linecap="round"/><circle cx="54" cy="6" r="5" fill="%s"/>' % (P3, P2, P, C, C))
tile('renewals', 'Renewal book', CTINT,
     '<circle cx="30" cy="30" r="23" fill="none" stroke="%s" stroke-width="4.5"/><path d="M30 7 A23 23 0 0 1 52 23" fill="none" stroke="%s" stroke-width="7" stroke-linecap="round"/>'
     '<path d="M30 17 v13 l9 6" fill="none" stroke="%s" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' % (P, C, P))
tile('streams', 'Revenue streams', TINT,
     '<path d="M4 14 C 22 14, 26 30, 56 30" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/><path d="M4 30 L56 30" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>'
     '<path d="M4 46 C 22 46, 26 30, 56 30" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % (P, P2, C))
tile('signoff', 'Sign-off', TINT,
     '<path d="M30 3 l22 9 v16 c0 15-9 24-22 29 c-13-5-22-14-22-29 V12z" fill="%s"/><path d="M19 30 l8 8 15-16" fill="none" stroke="%s" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' % (P, W))
tile('call', 'CRO call', CTINT,
     '<circle cx="30" cy="30" r="25" fill="none" stroke="%s" stroke-width="4.5"/><circle cx="30" cy="30" r="15" fill="none" stroke="%s" stroke-width="4.5"/><circle cx="30" cy="30" r="6" fill="%s"/>'
     '<path d="M30 30 L54 6" stroke="%s" stroke-width="4.5" stroke-linecap="round"/><path d="M46 4 h9 v9" fill="none" stroke="%s" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' % (P, P2, C, P, P))
tile('capacity', 'Capacity and hiring', TINT,
     '<circle cx="18" cy="18" r="8" fill="%s"/><path d="M4 48 c0-11 6-18 14-18 s14 7 14 18z" fill="%s"/>'
     '<circle cx="42" cy="18" r="8" fill="%s"/><path d="M28 48 c0-11 6-18 14-18 s14 7 14 18z" fill="%s"/>'
     '<circle cx="48" cy="48" r="10" fill="%s"/><path d="M48 43 v10 M43 48 h10" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>' % (P, P, P2, P2, C, W))
tile('positions', 'Positions', TINT,
     '<rect x="21" y="2" width="18" height="14" rx="4" fill="%s"/><path d="M30 16 v8 M10 24 h40 M10 24 v8 M30 24 v8 M50 24 v8" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>'
     '<rect x="2" y="32" width="16" height="13" rx="4" fill="%s"/><rect x="22" y="32" width="16" height="13" rx="4" fill="%s"/><rect x="42" y="32" width="16" height="13" rx="4" fill="%s" stroke="%s" stroke-width="3" stroke-dasharray="4 3"/>' % (P, P3, P2, P2, W, C))
tile('costlines', 'Cost planning lines', CTINT,
     '<path d="M6 12 H54 M6 30 H54 M6 48 H54" stroke="%s" stroke-width="4" stroke-linecap="round"/>'
     '<circle cx="20" cy="12" r="7" fill="%s"/><circle cx="40" cy="30" r="7" fill="%s"/><circle cx="28" cy="48" r="7" fill="%s"/>' % (P3, P, C, P2))
tile('netsuite', 'Actuals from NetSuite', TINT,
     '<rect x="6" y="4" width="34" height="46" rx="5" fill="%s"/><path d="M14 16 h18 M14 26 h18 M14 36 h12" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>'
     '<circle cx="44" cy="42" r="14" fill="%s"/><path d="M30 42 h28 M44 28 c-6 8-6 20 0 28 M44 28 c6 8 6 20 0 28" fill="none" stroke="%s" stroke-width="2.8"/>' % (P, W, C, W))
tile('pnl', 'Two P&Ls, one model', TINT,
     '<rect x="2" y="8" width="30" height="44" rx="5" fill="%s"/><rect x="26" y="4" width="30" height="44" rx="5" fill="%s"/>'
     '<path d="M33 16 h16 M33 24 h16 M33 32 h10" stroke="%s" stroke-width="3.5" stroke-linecap="round"/><path d="M33 40 h16" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (P3, P, W, C))
tile('realign', 'Realign departments', CTINT,
     '<rect x="2" y="4" width="20" height="14" rx="4" fill="%s"/><rect x="38" y="4" width="20" height="14" rx="4" fill="%s"/><rect x="20" y="42" width="20" height="14" rx="4" fill="%s"/>'
     '<path d="M12 18 C 12 32, 30 28, 30 42" fill="none" stroke="%s" stroke-width="3.5" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M48 18 C 48 32, 30 28, 30 40" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/>'
     '<path d="M24 36 l6 6 6-6" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' % (P3, P, P2, P3, C, C))
tile('closeround', 'Close the round', TINT,
     '<rect x="4" y="4" width="52" height="52" rx="8" fill="%s"/><path d="M14 18 l4 4 8-8 M14 32 l4 4 8-8" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
     '<path d="M32 18 h14 M32 32 h14" stroke="%s" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="46" r="4" fill="%s"/><path d="M32 46 h14" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (P, W, P3, C, P3))
tile('steps', 'The four steps', TINT,
     '<rect x="2" y="40" width="13" height="16" rx="3" fill="%s"/><rect x="16" y="30" width="13" height="26" rx="3" fill="%s"/><rect x="30" y="18" width="13" height="38" rx="3" fill="%s"/><rect x="44" y="6" width="13" height="50" rx="3" fill="%s"/>' % (P3, P2, P, C))
tile('views', 'Views for the room', CTINT,
     '<rect x="2" y="10" width="38" height="28" rx="5" fill="%s"/><rect x="20" y="24" width="38" height="28" rx="5" fill="%s" stroke="%s" stroke-width="3"/>'
     '<path d="M28 44 l7-8 6 5 9-11" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' % (P3, P, CTINT, C))
tile('status', 'Where the round stands', TINT,
     '<path d="M6 42 A24 24 0 0 1 54 42" fill="none" stroke="%s" stroke-width="7" stroke-linecap="round"/><path d="M6 42 A24 24 0 0 1 38 19" fill="none" stroke="%s" stroke-width="7" stroke-linecap="round"/>'
     '<path d="M30 42 L44 24" stroke="%s" stroke-width="4.5" stroke-linecap="round"/><circle cx="30" cy="42" r="6" fill="%s"/>' % (P3, P, C, P))

# Orgvue's mark (from orgvue.com); replace with the client's own traced mark
MARK = ('<g transform="translate(1627 16) scale(0.03)">'
        '<path fill="#EA5D5F" d="m9695 612-299 187c69 124 108 267 108 418 0 152-39 294-108 418l299 187 956-552c41-24 41-82 0-106l-956-552zm-159-92L8768 77c-31-18-70-6-85 26-41 82-78 167-110 253-99 268-153 558-153 861l1116-697z"/>'
        '<path fill="#EA5D5F" d="M8420 1216c0 303 54 593 153 861 32 87 69 171 110 253 16 32 55 43 85 26l768-443-1116-697z"/></g>')

def banner(name, title):
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="110" viewBox="0 0 2000 110" role="img" aria-label="December reforecast, %s">'
           '<rect width="2000" height="110" fill="%s"/>'
           '<path d="M0 80 C 300 80, 420 40, 740 46 S 1220 88, 1540 54 S 1860 32, 2000 36 L2000 110 L0 110 Z" fill="#5B3A93"/>'
           '<path d="M0 94 C 360 94, 500 66, 840 72 S 1320 100, 1640 78 S 1900 64, 2000 66 L2000 110 L0 110 Z" fill="#6C4BA8"/>'
           '%s'
           '<circle cx="760" cy="34" r="5" fill="%s"/><circle cx="960" cy="24" r="4" fill="%s"/><circle cx="1180" cy="30" r="6" fill="%s"/><circle cx="1400" cy="22" r="4" fill="%s"/>'
           '<text x="44" y="44" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" letter-spacing="1.6" fill="#FFFFFF" fill-opacity="0.85">DECEMBER REFORECAST · FY 27</text>'
           '<text x="44" y="78" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#FFFFFF">%s</text>'
           '</svg>\n') % (title, P, MARK, C, P3, C, P3, title.replace('&', '&amp;'))
    io.open(os.path.join(OUT, 'banner-%s.svg' % name), 'w', encoding='utf-8', newline='\n').write(svg)

banner('1-revenue', 'Revenue and ARR')
banner('2-cro', 'CRO plan and capacity')
banner('3-costs', 'Costs')
banner('4-pnl', 'P&amp;L and structure')
print(sorted(os.listdir(OUT)))
