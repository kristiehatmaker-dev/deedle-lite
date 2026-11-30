//go:build windows

package main

import (
	"runtime"
	"strings"
	"syscall"
	"unicode/utf16"
	"unsafe"
)

var (
	user32           = syscall.NewLazyDLL("user32.dll")
	kernel32         = syscall.NewLazyDLL("kernel32.dll")
	procRegHotKey    = user32.NewProc("RegisterHotKey")
	procUnregHotKey  = user32.NewProc("UnregisterHotKey")
	procGetMessageW  = user32.NewProc("GetMessageW")
	procOpenClip     = user32.NewProc("OpenClipboard")
	procCloseClip    = user32.NewProc("CloseClipboard")
	procGetClipData  = user32.NewProc("GetClipboardData")
	procGlobalLock   = kernel32.NewProc("GlobalLock")
	procGlobalUnlock = kernel32.NewProc("GlobalUnlock")
)

const (
	modAlt       = 0x0001
	modControl   = 0x0002
	modShift     = 0x0004
	modWin       = 0x0008
	modNoRepeat  = 0x4000
	wmHotkey     = 0x0312
	cfUnicodeTxt = 13

	hotkeyIDTranslate = 101
	hotkeyIDToggle    = 102
)

type winPoint struct {
	X int32
	Y int32
}

type winMsg struct {
	Hwnd     uintptr
	Message  uint32
	WParam   uintptr
	LParam   uintptr
	Time     uint32
	Pt       winPoint
	LPrivate uint32
}

func readWindowsClipboardText() string {
	r, _, _ := procOpenClip.Call(0)
	if r == 0 {
		return ""
	}
	defer procCloseClip.Call()

	hMem, _, _ := procGetClipData.Call(cfUnicodeTxt)
	if hMem == 0 {
		return ""
	}
	ptr, _, _ := procGlobalLock.Call(hMem)
	if ptr == 0 {
		return ""
	}
	defer procGlobalUnlock.Call(hMem)

	var u16 []uint16
	for i := 0; i < 65536; i++ {
		ch := *(*uint16)(unsafe.Pointer(ptr + uintptr(i)*2))
		if ch == 0 {
			break
		}
		u16 = append(u16, ch)
	}
	return string(utf16.Decode(u16))
}

func parseShortcutSpec(spec string) (uintptr, uintptr, bool) {
	parts := strings.Split(strings.ToUpper(strings.TrimSpace(spec)), "+")
	if len(parts) == 0 {
		return 0, 0, false
	}
	var mods uintptr = modNoRepeat
	var vk uintptr
	for _, p := range parts {
		p = strings.TrimSpace(p)
		switch p {
		case "ALT", "OPTION":
			mods |= modAlt
		case "CTRL", "CONTROL", "COMMANDORCONTROL", "CMDORCTRL":
			mods |= modControl
		case "SHIFT":
			mods |= modShift
		case "WIN", "SUPER", "META":
			mods |= modWin
		default:
			if len(p) == 1 && p[0] >= 'A' && p[0] <= 'Z' {
				vk = uintptr(p[0])
			} else if len(p) == 1 && p[0] >= '0' && p[0] <= '9' {
				vk = uintptr(p[0])
			}
		}
	}
	if vk == 0 {
		return 0, 0, false
	}
	return mods, vk, true
}

func startPlatformHotkeys(translateShortcut, toggleShortcut string, onTranslate func(string), onOpenWindow func()) {
	go func() {
		runtime.LockOSThread()
		defer runtime.UnlockOSThread()

		if mods, vk, ok := parseShortcutSpec(translateShortcut); ok {
			procRegHotKey.Call(0, hotkeyIDTranslate, mods, vk)
			defer procUnregHotKey.Call(0, hotkeyIDTranslate)
		}
		if mods, vk, ok := parseShortcutSpec(toggleShortcut); ok {
			procRegHotKey.Call(0, hotkeyIDToggle, mods, vk)
			defer procUnregHotKey.Call(0, hotkeyIDToggle)
		}

		var m winMsg
		for {
			ret, _, _ := procGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
			if int32(ret) <= 0 {
				break
			}
			if m.Message == wmHotkey {
				switch m.WParam {
				case hotkeyIDTranslate:
					clip := readWindowsClipboardText()
					onTranslate(clip)
				case hotkeyIDToggle:
					onOpenWindow()
				}
			}
		}
	}()
}
