import dayjs from 'dayjs';
import { forceLeadingZero, utcTimeToLocalTime, localTimeToUtcTime } from '@nxt/libraries/time-helpers';

export const getCurrentTimeInTimezone = (timezone, options) => {
  let d = dayjs().tz(timezone);
  if(options?.add) {
    d = d.add(options.add.value, options.add.unit);
  }
  return `${ forceLeadingZero(d.hour()) }:${ forceLeadingZero(d.minute()) }`;
};


/**
 * Command scheduling functions
 */

export const combineScheduledTaskTime = timezone => ({ id, task_type, fs_command, hour, minute, is_repeating }) => {
  const { localHour, localMinute } = utcTimeToLocalTime({ hour, minute }, timezone);
  return {
    id, task_type, fs_command, is_repeating,
    time: `${ forceLeadingZero(localHour) }:${ forceLeadingZero(localMinute) }`,
  };
};

export const splitScheduledTaskTime = timezone => ({ id, task_type, fs_command, time, is_repeating, is_deleted }) => {
  const [ hour, minute ] = time.split(':').map(num => parseInt(num));
  const { utcHour, utcMinute } = localTimeToUtcTime({ hour, minute }, timezone);
  return { id, task_type, fs_command, hour: utcHour, minute: utcMinute, is_repeating, is_deleted };
};

