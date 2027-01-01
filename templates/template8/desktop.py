"""Opens the app in a desktop window: pip install -r requirements.txt, then python desktop.py"""
import ctypes
import logging
import os
import re
import subprocess
from ctypes import wintypes
from logging.handlers import RotatingFileHandler
from pathlib import Path

import webview

INDEX = Path(__file__).resolve().parent / 'index.html'
TOKENS = INDEX.parent / 'design-system' / 'tokens.css'
# %LOCALAPPDATA% on Windows; the fallback is only for trying the app on a Mac.
DATA = Path(os.environ.get('LOCALAPPDATA') or Path.home() / 'Library' / 'Application Support') / 'Space Agents'


def folder_name(path):
    return Path(path).name or str(path)  # a drive root such as D:\ has no name


def skill_text(folder):
    """The folder's SKILL.md, or None if it has none."""
    file = os.path.join(folder, 'SKILL.md')
    if not os.path.isfile(file):
        return None
    try:
        with open(file, encoding='utf-8-sig', errors='replace') as f:
            return f.read()
    except OSError:
        logging.exception('Could not read %s', file)
        return ''  # still a skill: the page lists it by its folder's name


class Api:
    """The page's window.pywebview.api. pywebview runs each call on its own thread."""

    def __init__(self):
        self._picked = set()  # folders chosen in the dialog this session: the only ones the page may read

    def pick_folder(self):
        chosen = webview.windows[0].create_file_dialog(webview.FileDialog.FOLDER)
        if not chosen:
            return None
        self._picked.add(chosen[0])
        return {'name': folder_name(chosen[0]), 'path': chosen[0]}

    def read_skills(self, path):
        """The folder is one skill if it holds a SKILL.md itself, else each subfolder with one is a skill."""
        if path not in self._picked:
            raise PermissionError('Choose this folder again to read its skills.')
        own = skill_text(path)
        if own is not None:
            return [{'folder': folder_name(path), 'text': own}]
        found = [(sub.name, skill_text(sub)) for sub in Path(path).iterdir()]
        return [{'folder': name, 'text': text} for name, text in found if text is not None]

    def open_data_folder(self):
        if hasattr(os, 'startfile'):  # Windows only
            os.startfile(DATA)
        else:
            subprocess.run(['open', DATA], check=True)

    def log_error(self, text):
        logging.error('Page: %s', text)


def background():
    """--color-bg from tokens.css, by the Windows theme: Python can't see the one saved in the page."""
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Microsoft\Windows\CurrentVersion\Themes\Personalize') as key:
            light = winreg.QueryValueEx(key, 'AppsUseLightTheme')[0]
    except (ImportError, OSError):  # not Windows, or never set
        light = 1
    light_bg, dark_bg = re.findall(r'--color-bg: (#\w+)', TOKENS.read_text(encoding='utf-8'))
    return light_bg if light else dark_bg


def opening_size():
    """1280 x 800, or less where the screen has less room: at 150% a 1920 x 1080 laptop is only 1280 x 688 without its taskbar."""
    width, height = 1280, 800
    area = wintypes.RECT()
    if os.name == 'nt' and ctypes.windll.user32.SystemParametersInfoW(0x30, 0, ctypes.byref(area), 0):  # SPI_GETWORKAREA, in real pixels
        scale = ctypes.windll.user32.GetDpiForSystem() / 96
        width = min(width, int((area.right - area.left) / scale))
        height = min(height, int((area.bottom - area.top) / scale))
    return width, height


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    # pywebview's own errors land here too. backslashreplace: half an emoji in a page error must not lose the entry.
    logging.basicConfig(format='%(asctime)s %(levelname)s %(message)s', handlers=[RotatingFileHandler(
        DATA / 'space-agents.log', maxBytes=1_000_000, backupCount=3, encoding='utf-8', errors='backslashreplace')])
    if os.name == 'nt':
        # Redraw at each monitor's own scale (per-monitor v2). pywebview asks for one scale for all of them, which blurs the text
        # on the others; the first call wins.
        ctypes.windll.user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
    width, height = opening_size()
    window = webview.create_window('Space Agents', str(INDEX), width=width, height=height, min_size=(640, 540),
                                   background_color=background(), text_select=True, zoomable=True)
    # Not js_api=: that lets the page call through any attribute, such as read_skills.__globals__, and skip the folder check.
    api = Api()
    window.expose(api.pick_folder, api.read_skills, api.open_data_folder, api.log_error)
    webview.start(private_mode=False, storage_path=str(DATA))  # the default storage folder is shared by every pywebview app


if __name__ == '__main__':
    main()
