// Familien-Chat · nur getippter Text. Kein Netz in dieser Datei.
export const MAX_TEXT = 80;

export function sauberText(roh) {
  return String(roh == null ? '' : roh).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
}
