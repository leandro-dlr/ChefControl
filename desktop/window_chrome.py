"""ChefControl's native title bar, outside the web content and its modal dialogs."""
import ctypes
from ctypes import wintypes


class WindowChrome:
    def __init__(self, window, logo_path):
        from System import Action
        from System.Drawing import Color, Font, FontStyle, Image, Pen, Point, Size
        from System.Drawing.Drawing2D import SmoothingMode
        from System.Windows.Forms import (AccessibleRole, Button, DockStyle, FlatStyle,
            FormWindowState, Label, MouseButtons, Panel, PictureBox, PictureBoxSizeMode, ToolTip)

        self.window = window
        self.form = window.native
        self._action = Action
        self._maximized = FormWindowState.Maximized
        self._normal = FormWindowState.Normal
        self._minimized = FormWindowState.Minimized
        self._px = lambda value: round(value * self.form.DeviceDpi / 96)
        px = self._px
        cream = Color.FromArgb(255, 253, 249)
        ink = Color.FromArgb(40, 25, 18)
        orange = Color.FromArgb(224, 83, 60)
        amber = Color.FromArgb(255, 220, 138)

        # pywebview saves the pre-fullscreen border before applying frameless=True.
        # Restore to the custom frame as well, keeping the native title bar hidden.
        self.form.old_style = self.form.FormBorderStyle
        self.bar = Panel()
        self.bar.Name = 'ChefControlTitleBar'
        self.bar.AccessibleName = 'Barra da janela ChefControl'
        self.bar.BackColor = cream
        self.bar.Height = px(46)
        self.bar.Dock = DockStyle.Top
        self.tooltip = ToolTip()
        self.buttons = {}

        logo = PictureBox()
        logo.Image = Image.FromFile(str(logo_path))
        logo.SizeMode = PictureBoxSizeMode.Zoom
        logo.Location = Point(px(14), px(10))
        logo.Size = Size(px(26), px(26))
        self.bar.Controls.Add(logo)
        labels = []
        next_left = px(49)
        for text, color in [('Chef', ink), ('Control', orange)]:
            label = Label()
            label.Text = text
            label.AutoSize = True
            label.ForeColor = color
            label.BackColor = cream
            label.Font = Font('Segoe UI', 10, FontStyle.Bold)
            label.Location = Point(next_left, px(13))
            self.bar.Controls.Add(label)
            next_left += label.PreferredSize.Width
            labels.append(label)

        actions = Panel()
        actions.Dock = DockStyle.Right
        actions.Width = px(144)
        self.bar.Controls.Add(actions)

        def paint_icon(kind, button, graphics):
            graphics.SmoothingMode = SmoothingMode.AntiAlias
            size = px(12)
            x = (button.Width - size) // 2
            y = (button.Height - size) // 2
            pen = Pen(button.ForeColor, max(1.5, px(1.5)))
            try:
                if kind == 'minimize':
                    graphics.DrawLine(pen, x, y + size // 2, x + size, y + size // 2)
                elif kind == 'close':
                    graphics.DrawLine(pen, x, y, x + size, y + size)
                    graphics.DrawLine(pen, x + size, y, x, y + size)
                elif self.expanded:
                    offset = px(3)
                    graphics.DrawRectangle(pen, x + offset, y, size - offset, size - offset)
                    graphics.FillRectangle(self._cream_brush, x, y + offset, size - offset, size - offset)
                    graphics.DrawRectangle(pen, x, y + offset, size - offset, size - offset)
                else:
                    graphics.DrawRectangle(pen, x, y, size, size)
            finally:
                pen.Dispose()

        from System.Drawing import SolidBrush
        self._cream_brush = SolidBrush(cream)
        for index, (kind, label, action) in enumerate([
            ('minimize', 'Minimizar janela', self.minimize),
            ('maximize', 'Restaurar janela', self.toggle),
            ('close', 'Fechar ChefControl', self.close),
        ]):
            button = Button()
            button.Name = f'ChefControl-{kind}'
            button.AccessibleName = label
            button.AccessibleRole = AccessibleRole.PushButton
            button.TabIndex = index
            button.FlatStyle = FlatStyle.Flat
            button.FlatAppearance.BorderSize = 0
            button.FlatAppearance.MouseOverBackColor = orange if kind == 'close' else amber
            button.FlatAppearance.MouseDownBackColor = orange if kind == 'close' else amber
            button.BackColor = cream
            button.ForeColor = ink
            button.Location = Point(px(index * 48), 0)
            button.Size = Size(px(48), px(44))
            button.Click += lambda sender, event, callback=action: callback()
            button.Paint += lambda sender, event, icon=kind: paint_icon(icon, sender, event.Graphics)
            if kind == 'close':
                def close_hover(sender, _):
                    sender.ForeColor = Color.White
                def close_leave(sender, _):
                    sender.ForeColor = ink
                button.MouseEnter += close_hover
                button.MouseLeave += close_leave
            self.tooltip.SetToolTip(button, label)
            actions.Controls.Add(button)
            self.buttons[kind] = button

        def border(sender, event):
            pen = Pen(ink, px(2))
            try:
                event.Graphics.DrawLine(pen, 0, sender.Height - px(1), sender.Width, sender.Height - px(1))
            finally:
                pen.Dispose()
        self.bar.Paint += border
        actions.Paint += border

        user32 = ctypes.WinDLL('user32', use_last_error=True)
        user32.SendMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
        user32.SendMessageW.restype = ctypes.c_ssize_t
        def drag(sender, event):
            if event.Button == MouseButtons.Left and event.Clicks == 1 and not self.expanded:
                user32.ReleaseCapture()
                user32.SendMessageW(self.form.Handle.ToInt64(), 0xA1, 2, 0)
        def double_click(sender, event):
            if event.Button == MouseButtons.Left:
                self.toggle()
        for control in [self.bar, logo, *labels]:
            control.MouseDown += drag
            control.MouseDoubleClick += double_click

        self.form.Controls.Add(self.bar)
        # Dock the top bar first, then let the existing WebView fill the remainder.
        self.bar.SendToBack()
        self.form.Resize += lambda *_: self.sync()
        def dispose_resources(*_):
            self.tooltip.Dispose()
            self._cream_brush.Dispose()
            logo.Image.Dispose()
        self.form.FormClosed += dispose_resources
        self.sync()

    @property
    def expanded(self):
        return self.form.is_fullscreen or self.form.WindowState == self._maximized

    def invoke(self, callback):
        if self.form.InvokeRequired:
            self.form.Invoke(self._action(callback))
        else:
            callback()

    def sync(self):
        button = self.buttons['maximize']
        label = 'Restaurar janela' if self.expanded else 'Maximizar janela'
        button.AccessibleName = label
        self.tooltip.SetToolTip(button, label)
        button.Invalidate()

    def minimize(self):
        self.invoke(lambda: setattr(self.form, 'WindowState', self._minimized))

    def toggle(self):
        def apply():
            if self.form.is_fullscreen:
                self.form.toggle_fullscreen()
            elif self.form.WindowState == self._maximized:
                self.form.WindowState = self._normal
            else:
                self.form.toggle_fullscreen()
            self.sync()
        self.invoke(apply)

    def close(self):
        self.invoke(self.form.Close)

    def click(self, name):
        # PerformClick ignores controls on hidden forms. Raise the actual Click
        # event for the isolated native smoke test without showing a test window.
        from System import Array, EventArgs, Object
        from System.Reflection import BindingFlags
        def dispatch():
            button = self.buttons[name]
            method = button.GetType().GetMethod('OnClick', BindingFlags.Instance | BindingFlags.NonPublic)
            method.Invoke(button, Array[Object]([EventArgs.Empty]))
        self.invoke(dispatch)

    def restore_after_minimize(self):
        self.invoke(lambda: setattr(self.form, 'WindowState', self._maximized))
