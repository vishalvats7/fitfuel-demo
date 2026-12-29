const FORMAT = /^[^\s@<>"]+@(?:[^\s@<>".]+\.)+[^\s@<>".]{2,}$/;
const LONGEST = 254;
export const looksLikeEmail = value => value.length <= LONGEST && FORMAT.test(value);
