#!/usr/bin/env python3
"""Bundles src/ into one self-contained HTML file. No dependencies."""
import pathlib
root = pathlib.Path(__file__).parent
src, dist = root/'src', root/'dist'
dist.mkdir(exist_ok=True)
css = (src/'style.css').read_text()
js = '\n'.join(p.read_text() for p in sorted(src.glob('[0-9]*.js')))
wall = (src/'wallpaper.svg').read_text().strip()
shell = '''<div id="boot"></div>
<div id="os" hidden>
  <main id="desk"><div id="wall">'''+wall+'''</div>
    <form id="deskform" class="websearch" role="search"><span aria-hidden="true">⌕</span><input id="deskq" placeholder="Search the web…" autocomplete="off" aria-label="Search the web"></form>
    <nav id="icons" aria-label="Desktop"></nav>
    <aside id="balance"></aside>
    <div id="installs" aria-live="polite"></div>
  </main>
  <footer id="taskbar">
    <button id="startbtn" data-a="startmenu" aria-label="Start menu"><span class="oslogo"></span></button>
    <form id="taskform" class="tsearch" role="search"><span aria-hidden="true">⌕</span><input id="taskq" placeholder="Search" autocomplete="off" aria-label="Search from the taskbar"></form>
    <nav id="dock" aria-label="Taskbar apps"></nav>
    <div id="sys"></div>
  </footer>
  <div id="startmenu" hidden></div>
  <div id="tray" hidden></div>
</div>
<div id="toasts" aria-live="polite"></div>
<div id="modal" hidden></div>'''
fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap">'
page = f'<title>Five Hundred</title>\n{fonts}\n<style>\n{css}</style>\n{shell}\n<script>\n(()=>{{\n{js}\n}})();\n</script>\n'
(dist/'page.html').write_text(page)
(dist/'FiveHundred.html').write_text('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>\n'+page+'</body></html>\n')
print('built', len(page)//1024, 'KB')
