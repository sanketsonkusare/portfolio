/** Whether it is the middle of the night, midnight to six, in a time zone. */
export function asleep(now, timeZone) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(now));
  return hour < 6;
}
