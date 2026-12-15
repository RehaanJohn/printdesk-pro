"use client";

export interface RecentRecord {
  href: string;
  label: string;
  detail: string;
}

function key(login: string) {
  return `df.recent.v1.${login.trim().toLowerCase()}`;
}

export function getRecentRecords(login: string): RecentRecord[] {
  try {
    return JSON.parse(localStorage.getItem(key(login)) ?? "[]") as RecentRecord[];
  } catch {
    return [];
  }
}

export function rememberRecord(login: string, record: RecentRecord) {
  try {
    const previous = getRecentRecords(login).filter((entry) => entry.href !== record.href);
    localStorage.setItem(key(login), JSON.stringify([record, ...previous].slice(0, 6)));
  } catch {
    // The workspace still works when browser storage is blocked.
  }
}
