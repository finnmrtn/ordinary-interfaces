#!/usr/bin/env python3
"""Uses every free React Native component on an Android phone: opens its page, photographs it, does what a finger would do and looks whether the app is still there.

The app has to be installed on the one device `adb devices` names. Pictures go to shots-android/.
  python3 android.py                 every page: at rest, used, with text at twice its size, and once more without motion
  python3 android.py chip,drawer     only these
"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APP, OUT = 'com.ordinary.native_demo', 'shots-android'
only = sys.argv[1].split(',') if len(sys.argv) > 1 else None
bad, small = [], set()


def adb(*a, raw=False, wait=40):
    try:
        r = subprocess.run(['adb', *a], capture_output=True, timeout=wait).stdout
    except subprocess.TimeoutExpired:
        r = b''
    return r if raw else r.decode(errors='replace')


def shell(x, **k):
    return adb('shell', x, **k)


class Node:
    def __init__(self, e):
        self.id, self.text, self.label = e.get('resource-id', '').split('/')[-1], e.get('text', ''), e.get('content-desc', '')
        self.on = e.get('checked') == 'true' or e.get('selected') == 'true'
        self.press, self.kind = e.get('clickable') == 'true', e.get('class', '').split('.')[-1]
        self.x1, self.y1, self.x2, self.y2 = map(int, re.findall(r'-?\d+', e.get('bounds', '[0,0][0,0]')))

    def at(self, x=0.5, y=0.5):
        return round(self.x1 + (self.x2 - self.x1) * x), round(self.y1 + (self.y2 - self.y1) * y)


def look():
    """What TalkBack would find on the screen. Empty while something moves without end, for then Android never gives an answer."""
    if 'dumped' not in shell('uiautomator dump /sdcard/look.xml', wait=25):
        return []
    try:
        return [Node(e) for e in ET.fromstring(adb('exec-out', 'cat', '/sdcard/look.xml')).iter('node')]
    except ET.ParseError:
        return []


def find(what, wait=6.0):
    """`#part` is a test id, everything else is what it is called or what it says."""
    end = time.time() + wait
    while True:
        for n in look():
            if (n.id == what[1:]) if what.startswith('#') else (what in (n.label, n.text) or n.label.startswith(what + ',')):
                return n
        if time.time() > end:
            return None


def alive():
    return bool(shell(f'pidof {APP}').strip())


class Page:
    def __init__(self, name, way):
        self.name, self.way = name, way

    def miss(self, x):
        bad.append(f'{self.name}{self.way}: {x}')
        print(f'FAIL  {bad[-1]}', flush=True)

    def tap(self, what, x=0.5, y=0.5):
        n = find(what)
        if n:
            shell('input tap %d %d' % n.at(x, y))
            time.sleep(0.6)
        else:
            self.miss(f'{what} is not there')

    def hold(self, what):
        n = find(what)
        if n:
            a, b = n.at()
            shell(f'input swipe {a} {b} {a} {b} 900')
            time.sleep(0.4)
        else:
            self.miss(f'{what} is not there')

    def drag(self, what, x1, x2):
        n = find(what)
        if n:
            (a, b), (c, d) = n.at(x1), n.at(x2)
            shell(f'input swipe {a} {b} {c} {d} 500')
            time.sleep(0.6)
        else:
            self.miss(f'{what} is not there')

    def type(self, text):
        shell('input text ' + text.replace(' ', '%s'))
        time.sleep(0.8)

    def see(self, what):
        if not find(what):
            self.miss(f'{what} never came')

    def gone(self, what):
        end = time.time() + 5
        while time.time() < end:
            if not any(what in (n.label, n.text) for n in look()):
                return
        self.miss(f'{what} is still there')

    def on(self, what):
        n = find(what)
        if not n or not n.on:
            self.miss(f'TalkBack does not hear that {what} is chosen')

    def shot(self, more=''):
        png = adb('exec-out', 'screencap', '-p', raw=True)
        with open(f'{OUT}/{self.name}{self.way}{more}.png', 'wb') as f:
            f.write(png)


def steps(p):
    """What can be done with it, after it has been photographed at rest."""
    def dialog(sure):
        p.tap('#open'); p.see(sure); p.shot('-open'); p.tap(sure); p.gone(sure)
    return {
        'accordion': lambda: (p.tap('And a dog?'), p.see('A small one.')),
        'avatar': None, 'badge': None,
        'banner': lambda: (p.tap('Close'), p.gone('Your card runs out in March')),
        'bannersign': lambda: (p.tap('Close'), p.gone('Your card runs out in March'), p.tap('Bring it back'), p.see('Your card runs out in March')),
        'button': lambda: (p.tap('#part'), p.see('sent')),
        'buttongroup': lambda: (p.tap('Hall'), time.sleep(0.5)),
        'checkbox': lambda: (p.tap('#part'), p.on('#part')),
        'checkboxes': lambda: p.tap('Hall'),
        'chip': lambda: (p.tap('#part'), p.on('#part')),
        'confirmdialog': lambda: (dialog('Delete it'), p.see('deleted')),
        'context': lambda: (p.hold('#part'), p.see('Edit'), p.shot('-open'), p.tap('Edit'), p.see('edit')),
        'count': None,
        'dialog': lambda: dialog('Save'),
        'drawer': lambda: (p.tap('#open'), p.see('Rooms')),
        'fielderror': lambda: (p.tap('#open'), p.see('The ending is missing')),
        'iconbutton': lambda: (p.tap('#part'), p.see('saved')),
        'menu': lambda: (p.tap('#part'), p.see('More'), p.shot('-open'), p.tap('More'), p.see('Copy'), p.tap('Copy'), p.see('copy')),
        'numberfield': lambda: p.tap('82.5'),
        'password': lambda: p.tap('Show'),
        'popover': lambda: (p.tap('#part'), p.see('Two of them')),
        'progress': lambda: p.tap('#open'),
        'radio': lambda: p.tap('Hall'),
        'searchfield': lambda: (p.tap('#part'), p.type('ly'), p.see('Lyon'), p.shot('-open'), p.tap('Lyon')),
        'segmented': lambda: (p.tap('Month'), p.on('Month')),
        'select': lambda: (p.tap('#part'), p.see('Hall'), p.shot('-open'), p.tap('Hall')),
        'skeleton': lambda: (p.tap('#open'), p.see('The Long Room')),
        'slider': lambda: p.drag('#part', 0.3, 0.8),
        'spinner': None,
        'stepper': lambda: (p.tap('#part-plus'), p.see('9 chairs')),
        'switch': lambda: (p.tap('#part'), p.on('#part')),
        'tabbar': lambda: p.tap('Inbox'),
        'textarea': lambda: (p.tap('We arrive around nine.'), p.type(' See you then')),
        'textfield': lambda: (p.tap('Name'), p.type('Ada')),
        'themepicker': lambda: p.tap('Dark'),
        'toggle': lambda: (p.tap('#part'), p.on('#part')),
        'togglegroup': lambda: p.tap('Hall'),
        'tooltip': lambda: (p.hold('#tipped'), time.sleep(0.3)),
    }


def walk(way='', use=True, still=False):
    dense = int(re.findall(r'\d+', shell('wm density') or '420')[-1]) / 160
    for name in steps(None):
        if only and name not in only:
            continue
        p = Page(name, way)
        shell(f'am force-stop {APP}')
        shell('logcat -c')
        shell(f"am start -W -n {APP}/.MainActivity -a android.intent.action.VIEW -d 'ordinary://{name}'")
        time.sleep(0.8)
        # What never stands still is only looked at.
        there = name == 'spinner' or find('#tipped' if name == 'tooltip' else '#part', 15) or find('#open', 1)
        if not there:
            p.miss('nothing on the page' if alive() else 'the app is gone')
        if alive() and not still:
            p.shot()
        if there and not way:
            for n in look():
                if n.press and not (n.label or n.text) and n.kind != 'ScrollView' and not n.id:
                    small.add(f'{name}: something can be pressed that has no name, {round((n.x2 - n.x1) / dense)} by {round((n.y2 - n.y1) / dense)}')
        if there and use and steps(p)[name]:
            steps(p)[name]()
            time.sleep(0.5)
            if alive() and not still:
                p.shot('-used')
        said = [x for x in shell('logcat -d -v brief').splitlines() if re.search(r'^[EF]/(ReactNativeJS|AndroidRuntime|libc|unknown:ReactNative)', x)]
        if not alive():
            p.miss('the app is gone')
        for x in said[:6]:
            print(f'  {name}{way}  {x[:300]}', flush=True)
        if any('ReactNativeJS' in x or 'AndroidRuntime' in x for x in said):
            p.miss('it wrote an error')
        if f'ANR in {APP}' in shell('logcat -d -s ActivityManager:E'):
            p.miss('it stood still')
        print(f'done  {name}{way}', flush=True)


os.makedirs(OUT, exist_ok=True)
# The home screen may give up on a slow machine. Its window would lie over every page. A stuck app is ended instead, ours too.
shell('settings put global hide_error_dialogs 1')
walk()
shell('settings put system font_scale 2.0')
walk('-large', use=False)
shell('settings put system font_scale 1.0')
for x in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'):
    shell(f'settings put global {x} 0')
walk('-calm', still=True)
for x in sorted(small):
    print('look ', x)
print(f'{len(steps(None))} pages, {len(bad)} bad')
sys.exit(1 if bad else 0)
