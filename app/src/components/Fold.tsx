// A section that folds shut to its heading. Whether each one is open is remembered on the device.
import { useState } from 'react';
import { Text } from 'react-native';
import { useTheme } from '../lib/theme';

const keyOf = (id: string) => `recomp:fold:${id}`;
export function useFold(id: string, open0 = true): [boolean, () => void, (v: boolean) => void] {
  const [open, setOpenS] = useState(() => { try { const v = localStorage.getItem(keyOf(id)); return v == null ? open0 : v === '1'; } catch { return open0; } });
  const setOpen = (v: boolean) => { setOpenS(v); try { localStorage.setItem(keyOf(id), v ? '1' : '0'); } catch { /* ignore */ } };
  return [open, () => setOpen(!open), setOpen];
}

export function Chevron({ open }: { open: boolean }) {
  const { c } = useTheme();
  return <Text style={{ fontSize: 13, color: c.ink2, transform: [{ rotate: open ? '0deg' : '-90deg' }] }}>▼</Text>;
}
