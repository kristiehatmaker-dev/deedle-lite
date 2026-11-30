//go:build !windows

package main

func startPlatformHotkeys(translateShortcut, toggleShortcut string, onTranslate func(string), onOpenWindow func()) {
	// No-op on non-Windows platforms
}
