/* A format check only: something@domain.ending. Domain parts cannot contain a dot, so the pattern has one way to match and
   a long hostile value cannot slow it down. The value is never shown, sent or stored. */
const FORMAT = /^[^\s@<>"]+@(?:[^\s@<>".]+\.)+[^\s@<>".]{2,}$/;
const LONGEST = 254;   /* the longest address that email allows */

export const looksLikeEmail = value => value.length <= LONGEST && FORMAT.test(value);
