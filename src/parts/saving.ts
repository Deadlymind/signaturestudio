import { save as keep } from "@/kit";

let last = { name: "", at: 0 };

/** Saves a file. A double click makes one file, not two. */
export const save: typeof keep = (blob, name, options) => {
  const at = performance.now();
  if (name === last.name && at - last.at < 800) return;
  last = { name, at };
  keep(blob, name, options);
};
