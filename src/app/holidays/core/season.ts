// A day of any year; month is 1-12.
export interface YearDay {
  month: number;
  day: number;
}

// Both ends are included. A season may run over the New Year: from December to January.
export interface Season {
  from: YearDay;
  to: YearDay;
}

export function isInSeason(date: Date, season: Season): boolean {
  const today = order({ month: date.getMonth() + 1, day: date.getDate() });
  const from = order(season.from);
  const to = order(season.to);
  return from <= to ? today >= from && today <= to : today >= from || today <= to;
}

function order({ month, day }: YearDay): number {
  return month * 100 + day;
}
