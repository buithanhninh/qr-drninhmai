export type ThemePreference = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'qr-theme'

/**
 * Runs in <head> before first paint: resolves the saved preference (or the OS setting)
 * onto <html data-theme="light|dark" data-theme-pref="..."> so there is no flash.
 * Keep the logic in sync with applyTheme() in ThemeToggle.tsx.
 */
export const themeInitScript = `(function(){var root=document.documentElement;var pref="system";try{var saved=localStorage.getItem("${THEME_STORAGE_KEY}");if(saved==="light"||saved==="dark")pref=saved}catch(e){}var dark=pref==="dark"||(pref==="system"&&!!window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);root.setAttribute("data-theme",dark?"dark":"light");root.setAttribute("data-theme-pref",pref);root.style.colorScheme=dark?"dark":"light";if(pref!=="system"){var fix=function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",dark?"#030712":"#ffffff")})};fix();document.addEventListener("DOMContentLoaded",fix,{once:true})}})()`
