"""Test of the joint listening page with the real games, in a headless browser.

    python test_listen_all.py [--games DIR] [--chrome PATH] [--shots DIR]      DIR has the folders svenska, arrowlab, espanol (default: next to this site)

Needs: pip install playwright, python -m playwright install chromium, and ffmpeg. A missing recording is replaced by a tone."""
import argparse, http.server, json, os, posixpath, socketserver, subprocess, tempfile, threading, urllib.parse
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ap = argparse.ArgumentParser()
ap.add_argument('--games', default=os.path.dirname(os.path.dirname(HERE))); ap.add_argument('--chrome', default=''); ap.add_argument('--shots', default=''); args = ap.parse_args()
TMP = tempfile.mkdtemp(prefix='all_'); down = set(); courses = [False]
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2', '-ac', '1', '-ar', '24000', '-b:a', '48k', f'{TMP}/tone.mp3'], check=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        x = urllib.parse.unquote(path.split('?')[0]).strip('/').split('/')
        if x[0] in down: return '/nothing'
        f = os.path.join(HERE if x[0] == 'listen' else os.path.join(args.games, x[0]), *x[1:])
        if os.path.isdir(f): f = os.path.join(f, 'index.html')
        if courses[0] and f.endswith('listen.json'):                       # a course, as Arrow Lab will have it
            d = json.load(open(f, encoding='utf-8')); s = d['stories'][0]; d['courses'] = [{'title': 'Test', 'parts': [{'id': 'test-1', 'title': 'Part 1', 'lines': s['lines'][:6]}]}]; json.dump(d, open(TMP + '/l.json', 'w')); return TMP + '/l.json'
        return f if os.path.exists(f) or not f.endswith('.mp3') or '/en/' in f.replace(os.sep, '/') else TMP + '/tone.mp3'
    def log_message(self, *a): pass
class Server(socketserver.ThreadingTCPServer): daemon_threads = True; request_queue_size = 64
srv = Server(('127.0.0.1', 0), Handler); URL = f'http://127.0.0.1:{srv.server_address[1]}/'; threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = 0
def check(name, ok, info=''):
    global fails; fails += not ok; print('PASS' if ok else 'FAIL', name, info, flush=True)
SEED = """if(!localStorage['sv:model']){localStorage['sv:model']=JSON.stringify({v:1,theta:7.4,n:120,placed:true,sessions:3,items:{'l:bil_n':{b:5,n:3,ok:3,st:3,card:{s:20,d:5,due:4e12,last:Date.now(),reps:3,lapses:0}}},log:{}});
 localStorage['arrowlab:listen']=JSON.stringify({q:{},story:{},prefs:{kind:'recall'}})}"""
with sync_playwright() as p:
    def browser(sound=True): return p.chromium.launch(args=['--autoplay-policy=' + ('no-user-gesture-required' if sound else 'user-gesture-required')], **({'executable_path': args.chrome} if args.chrome else {}))
    b = browser(); c = b.new_context(viewport={'width': 390, 'height': 844}); c.add_init_script(SEED); errors = []
    def tab():
        g = c.new_page(); g.on('pageerror', lambda e: errors.append(str(e))); g.on('console', lambda m: m.type == 'warning' and errors.append(m.text)); return g
    store = lambda k: g.evaluate(f"JSON.parse(localStorage['{k}']||'{{}}')")
    g = tab(); g.goto(URL + 'listen/'); g.wait_for_selector('#go'); check('settings show three games', g.locator('.row').count() == 3, g.locator('#go').inner_text())
    if args.shots: os.makedirs(args.shots, exist_ok=True); g.screenshot(path=args.shots + '/all_settings.png')
    g.locator('[data-game=svenska] select').select_option('5'); g.locator('[data-game=espanol] select').select_option('5'); g.locator('[data-game=arrowlab] select').select_option('5')
    g.locator('[data-game=arrowlab] button').click(); g.reload(); g.wait_for_selector('#go')
    check('order and minutes are kept', g.evaluate("[...document.querySelectorAll('.row')].map(r=>r.dataset.game).join()") == 'arrowlab,svenska,espanol' and '15 min' in g.locator('#go').inner_text())
    g.click('#go'); g.wait_for_selector('#play', timeout=120000); g.wait_for_timeout(2500)
    T = g.evaluate("(()=>{const T=__all().run.T;return{dur:T.dur,parts:T.parts.map(x=>[x.k,x.from]),bytes:T.blob.size,left:T.left}})()")
    check('one track with all three, in order', [x[0] for x in T['parts']] == ['arrowlab', 'svenska', 'espanol'] and not T['left'], f"{T['dur']:.0f} s {T['parts']}")
    check('the length is about right', 780 < T['dur'] < 1100); check('times fit the sound', abs(T['bytes'] / 6000 - T['dur']) < 0.5, f"{T['bytes'] / 6000:.1f} / {T['dur']:.1f} s")
    check('it plays', g.evaluate('!__all().audio.paused && __all().audio.currentTime > 1'))
    url = g.evaluate("(async()=>{const b=new Uint8Array(await __all().run.T.blob.arrayBuffer());let s='';for(let i=0;i<b.length;i+=30000)s+=String.fromCharCode(...b.subarray(i,i+30000));return btoa(s)})()")
    import base64; open(TMP + '/t.mp3', 'wb').write(base64.b64decode(url)); r = subprocess.run(['ffmpeg', '-v', 'warning', '-i', TMP + '/t.mp3', '-f', 'null', '-'], capture_output=True, text=True).stderr
    check('the sound file is clean', not [x for x in r.splitlines() if 'Estimating' not in x], r[:200])
    if args.shots: g.screenshot(path=args.shots + '/all_chem.png')
    for n, k in enumerate(['arrowlab', 'svenska', 'espanol']):
        g.locator('.chips button').nth(n).click(); g.wait_for_timeout(300)
        for _ in range(14): g.get_by_label('Next', exact=True).click(); g.wait_for_timeout(350)
        check(f'{k}: text on the card', len(g.locator('.card').inner_text()) > 15, g.locator('.card').inner_text().replace('\n', ' | ')[:140])
        if args.shots: g.screenshot(path=f'{args.shots}/all_{k}.png')
        # walk through the whole part quickly, as if it was heard
        g.evaluate("""async(n)=>{const {run,audio}=__all();for(const s of run.T.segs.filter(s=>s.n===n)){audio.currentTime=s.t+0.01;audio.ontimeupdate();}}""", n)
    g.wait_for_timeout(300); g.click('#finish'); g.wait_for_selector('h1:has-text("Finished")')
    check('svenska remembers', len(store('sv:listen').get('sent', {})) > 0, str(len(store('sv:listen').get('sent', {})))); check('Spanish remembers', len(store('es:listen').get('sent', {})) > 0, str(len(store('es:listen').get('sent', {}))))
    a = store('arrowlab:listen'); check('Arrow Lab remembers, settings untouched', len(a['q']) > 0 and a['prefs'] == {'kind': 'recall'}, f"{len(a['q'])} questions, {a['story']}")
    check('saved svenska progress is kept', store('sv:model')['items']['l:bil_n']['card']['s'] == 20 and store('sv:model')['theta'] == 7.4)
    check('no errors', not errors, str(errors[:3]))
    courses[0] = True; g.goto('about:blank'); g.close(); g = tab(); g.goto(URL + 'listen/?go=1'); g.wait_for_selector('#play', timeout=120000); g.wait_for_timeout(1500)
    check('one tap on the icon: plays at once', g.locator('.tap').count() == 0 and g.evaluate('!__all().audio.paused'))
    check('a new course is used by itself', g.evaluate("__all().run.T.parts[0].segs[0].c") == json.load(open(TMP + '/l.json'))['courses'][0]['parts'][0]['lines'][0][2]); courses[0] = False
    down.add('espanol'); g.close(); n2 = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); n2.add_init_script(SEED); g = n2.new_page(); g.goto(URL + 'listen/?go=1'); g.wait_for_selector('#play', timeout=120000)
    check('a missing game is left out, the others play', g.evaluate("__all().run.T.parts.map(x=>x.k).join()") == 'svenska,arrowlab', g.evaluate("__all().run.T.left.join()")); down.clear(); n2.close()
    g = tab(); down.update(['svenska', 'arrowlab', 'espanol', 'listen']); g.goto(URL + 'listen/?go=1'); g.wait_for_selector('#play, #go', timeout=120000)
    check('offline: the saved copy opens and plays what is saved', g.locator('#play').count() == 1 and g.evaluate('__all().run.T.parts.length') == 3, g.evaluate("(__all().run?.T.parts||[]).map(x=>x.k+' '+Math.round(x.segs.at(-1).end)).join()")); down.clear(); b.close()
    b = browser(False); g = b.new_page(viewport={'width': 390, 'height': 844}); g.add_init_script(SEED); g.goto(URL + 'listen/?go=1', wait_until='commit'); g.wait_for_timeout(15000)
    if args.shots: g.screenshot(path=args.shots + '/all_tap.png')
    n = g.locator('.tap').count(); g.mouse.click(195, 420); g.wait_for_timeout(1500); check('sound blocked: one big button, then it plays', n == 1 and g.evaluate('!__all().audio.paused && !!__all().run')); b.close()
print('ALL PASSED' if not fails else f'{fails} FAILED'); raise SystemExit(bool(fails))
