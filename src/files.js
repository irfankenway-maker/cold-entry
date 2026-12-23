// The big files carry a print of their contents in their name once built (data/people.1a2b3c4d.bin), so a new release never meets old models or sounds that the browser kept.
const N = __FILES__;
export const named = (f) => N[f] || f;
