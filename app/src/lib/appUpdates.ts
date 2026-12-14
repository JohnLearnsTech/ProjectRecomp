// Over-the-air updates, applied without guesswork: check when the app opens or comes back,
// download in the background, then offer a one-tap restart (Android often keeps an app alive
// when it's swiped away, so waiting for a "next launch" can take days).
import * as Updates from 'expo-updates';
import { AppState, Linking, Platform } from 'react-native';
import { toast } from './toast';

let busy = false, offered = false, apkOffered = false, last = 0;

// Updates only reach the APK they were made for. When the app gains a native piece, a new APK is
// built on GitHub and the old one stops getting updates, so "no update" would quietly be wrong.
// Each APK release says which runtime it runs ("Runtime: <hash>"); if the newest one differs from
// this app's, offer the download.
const RELEASES = 'https://api.github.com/repos/JohnLearnsTech/ProjectRecomp/releases?per_page=10';
export async function newerApk(): Promise<{ url: string; name: string } | null> {
  const mine = Updates.runtimeVersion;
  if (!mine) return null;
  const res = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) return null;
  const list = (await res.json()) as { tag_name?: string; name?: string; body?: string; html_url: string; draft?: boolean; assets?: { name: string; browser_download_url: string }[] }[];
  for (const r of list) {
    const m = !r.draft && r.tag_name?.startsWith('apk-') ? /Runtime: ([0-9a-f]{40})/.exec(r.body ?? '') : null;
    if (!m) continue;
    if (m[1] === mine) return null;
    const apk = r.assets?.find((a) => a.name.endsWith('.apk'));
    return { url: apk?.browser_download_url ?? r.html_url, name: r.name ?? r.tag_name ?? 'New version' };
  }
  return null;
}

export async function checkForAppUpdate(manual = false) {
  if (Platform.OS === 'web' || !Updates.isEnabled || busy) return 'off';
  if (!manual && Date.now() - last < 10 * 60000) return 'skip';
  busy = true; last = Date.now();
  try {
    const r = await Updates.checkForUpdateAsync();
    if (!r.isAvailable) {
      const apk = await newerApk().catch(() => null);
      if (apk) {
        if (manual || !apkOffered) { apkOffered = true; toast('A new version of the app is out. Install it to keep getting updates.', () => Linking.openURL(apk.url), 'Download', 30000); }
        return 'apk';
      }
      if (manual) toast('You have the latest version.');
      return 'latest';
    }
    await Updates.fetchUpdateAsync();
    if (!offered || manual) { offered = true; toast('Update ready.', () => Updates.reloadAsync(), 'Restart', 20000); }
    return 'ready';
  } catch (e) {
    if (manual) toast('Couldn’t check for updates. Check your connection and try again.');
    return 'error';
  } finally { busy = false; }
}

/** Check now and whenever the app comes back to the foreground. */
export function watchAppUpdates() {
  checkForAppUpdate();
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') checkForAppUpdate(); });
  return () => sub.remove();
}

/** What this copy of the app is running, for Settings. */
export function runningUpdate() {
  if (Platform.OS === 'web' || !Updates.isEnabled) return 'Web version';
  const build = Updates.runtimeVersion ? ` · build ${Updates.runtimeVersion.slice(0, 6)}` : '';
  if (Updates.isEmbeddedLaunch || !Updates.createdAt) return `Built-in version (no updates applied yet)${build}`;
  const d = Updates.createdAt;
  return `Update of ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}${build}`;
}
